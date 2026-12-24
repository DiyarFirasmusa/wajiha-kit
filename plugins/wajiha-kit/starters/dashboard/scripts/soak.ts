import { mkdirSync, writeFileSync } from 'node:fs';
import { type CDPSession, chromium, type Page } from '@playwright/test';
import { PAGES } from '../e2e/pages.ts';
import {
  DEFAULT_LIMITS,
  judge,
  MIN_SAMPLES,
  type Sample,
} from './soak-analysis.ts';

const env = process.env;
const BASE_URL = env.SOAK_BASE_URL ?? 'http://localhost:3000';
const ROUTES =
  env.SOAK_ROUTES?.split(',') ??
  PAGES.filter(({ route }) => !route.includes(':')).map(({ path }) => path);
const CYCLES = Number(env.SOAK_CYCLES ?? 50);
const EVERY = Number(env.SOAK_SAMPLE_EVERY ?? 5);
const WARMUP = Number(env.SOAK_WARMUP ?? 3);
const SETTLE_MS = Number(env.SOAK_SETTLE_MS ?? 400);
const STEP_TIMEOUT_MS = Number(env.SOAK_STEP_TIMEOUT_MS ?? 60_000);
const OUT_DIR = 'test-results/soak';
const NO_COMPILED_CODE_IN_HEAP =
  '--js-flags=--no-opt --no-maglev --no-sparkplug';

async function within<T>(step: string, work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(new Error(`${step} did not finish in ${STEP_TIMEOUT_MS} ms`)),
      STEP_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([work, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

async function signIn(page: Page) {
  const username = page.locator('input[autocomplete="username"]');
  const app = page.locator('aside');
  await username.or(app).first().waitFor();
  if (!(await username.isVisible())) {
    return;
  }
  const password = env.SOAK_PASSWORD;
  if (!password) {
    throw new Error(
      'the app asks to sign in: set SOAK_USERNAME and SOAK_PASSWORD (test account only)',
    );
  }
  await username.fill(env.SOAK_USERNAME ?? 'admin');
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await username.waitFor({ state: 'detached' });
}

async function visit(page: Page, route: string) {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, route);
  await page.waitForTimeout(SETTLE_MS);
  const landed = new URL(page.url()).pathname;
  if (landed !== route) {
    throw new Error(`asked for ${route} but the app is on ${landed}`);
  }
  const inApp = await page
    .locator('aside')
    .first()
    .waitFor({ timeout: 10_000 })
    .then(
      () => true,
      () => false,
    );
  if (!inApp) {
    throw new Error(`${route} shows an error page, not a page of the app`);
  }
}

async function cycle(page: Page) {
  for (const route of ROUTES) {
    await visit(page, route);
  }
}

async function measure(session: CDPSession, count: number): Promise<Sample> {
  await session.send('Runtime.discardConsoleEntries');
  await session.send('HeapProfiler.collectGarbage');
  await session.send('HeapProfiler.collectGarbage');
  const { metrics } = await session.send('Performance.getMetrics');
  const value = (name: string) => {
    const metric = metrics.find((entry) => entry.name === name);
    if (!metric) {
      throw new Error(`Chromium reported no ${name}`);
    }
    return metric.value;
  };
  return {
    cycle: count,
    heapBytes: value('JSHeapUsedSize'),
    nodes: value('Nodes'),
    listeners: value('JSEventListeners'),
  };
}

async function run(): Promise<number> {
  if (!(CYCLES / EVERY >= MIN_SAMPLES)) {
    throw new Error(
      `SOAK_CYCLES / SOAK_SAMPLE_EVERY must be at least ${MIN_SAMPLES}`,
    );
  }
  const browser = await chromium.launch({ args: [NO_COMPILED_CODE_IN_HEAP] });
  try {
    const page = await browser.newPage({ baseURL: BASE_URL });
    await page.goto('/');
    await signIn(page);
    await page.evaluate(() => Reflect.set(window, '__soakDocument', true));
    for (let index = 0; index < WARMUP; index += 1) {
      await within('warm-up', cycle(page));
    }

    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    const samples: Sample[] = [];
    let recent: Sample[] = [];
    for (let count = 1; count <= CYCLES; count += 1) {
      await within(`cycle ${count}`, cycle(page));
      recent.push(
        await within(`sample at cycle ${count}`, measure(session, count)),
      );
      if (count % EVERY === 0) {
        recent.sort((a, b) => a.heapBytes - b.heapBytes);
        const sample = recent[Math.floor(recent.length / 2)];
        samples.push({ ...sample, cycle: count });
        console.log(
          `cycle ${count}: heap ${(sample.heapBytes / 1024 / 1024).toFixed(2)} MB, nodes ${sample.nodes}, listeners ${sample.listeners}`,
        );
        recent = [];
      }
    }
    if (!(await page.evaluate(() => Reflect.has(window, '__soakDocument')))) {
      throw new Error(
        'the page reloaded during the run, so the numbers mean nothing',
      );
    }

    const verdicts = judge(samples, {
      ...DEFAULT_LIMITS,
      heapBytes: Number(
        env.SOAK_MAX_HEAP_PER_CYCLE ?? DEFAULT_LIMITS.heapBytes,
      ),
    });
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(
      `${OUT_DIR}/report.json`,
      `${JSON.stringify({ baseUrl: BASE_URL, routes: ROUTES, samples, verdicts }, null, 2)}\n`,
    );
    for (const verdict of verdicts) {
      console.log(
        `${verdict.leak ? 'LEAK' : 'ok'} ${verdict.metric}: ${verdict.slope.toFixed(2)} per cycle (limit ${verdict.limit}, r2 ${verdict.r2.toFixed(2)})`,
      );
    }
    return verdicts.some((verdict) => verdict.leak) ? 1 : 0;
  } finally {
    await within('closing the browser', browser.close());
  }
}

try {
  process.exitCode = await run();
} catch (error) {
  console.error(
    `soak could not run: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 2;
}
