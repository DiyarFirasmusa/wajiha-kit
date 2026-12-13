import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium, devices } from '@playwright/test';
import { judge, medianSample } from './web-vitals.ts';

const budgets = JSON.parse(readFileSync('web-vitals.budgets.json', 'utf8'));
const runs = Number(process.env.VITALS_RUNS ?? budgets.runs);
const SERVER = join('.output', 'server', 'index.mjs');
const serverRendered = existsSync(SERVER);

if (!serverRendered && !existsSync(join('dist', 'index.html'))) {
  console.error('check:vitals: no build found. Run "npm run build" first.');
  process.exit(1);
}

const probe = createServer();
probe.listen(0, '127.0.0.1');
await once(probe, 'listening');
const address = probe.address();
const port = typeof address === 'object' && address !== null ? address.port : 0;
probe.close();
await once(probe, 'close');
const origin = `http://127.0.0.1:${port}`;

const command = serverRendered
  ? [SERVER]
  : [
      join('node_modules', 'vite', 'bin', 'vite.js'),
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ];
const server = spawn(process.execPath, command, {
  stdio: 'ignore',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(port),
    CONTACT_WEBHOOK_URL:
      process.env.CONTACT_WEBHOOK_URL ?? 'http://127.0.0.1:9/unused',
  },
});
const stop = () => {
  if (server.exitCode === null) {
    server.kill();
  }
};
process.on('exit', stop);

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline && server.exitCode === null) {
    try {
      await fetch(origin, { redirect: 'manual' });
      return;
    } catch {
      await sleep(250);
    }
  }
  throw new Error('the built server did not answer within 30 s');
}

function observe() {
  window.requestIdleCallback = undefined;
  const vitals = { lcp: 0, lazyLcp: 0, cls: 0, tbt: 0 };
  window.kitVitals = vitals;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      vitals.lcp = entry.startTime;
      vitals.lazyLcp =
        entry.element?.getAttribute('loading') === 'lazy' ? 1 : 0;
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      vitals.cls += entry.hadRecentInput ? 0 : entry.value;
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      vitals.tbt += Math.max(0, entry.duration - 50);
    }
  }).observe({ type: 'longtask', buffered: true });
}

function scrollToEnd() {
  return new Promise((resolve) => {
    let last;
    let blocked = 0;
    let frames = 0;
    const step = (now) => {
      blocked += last === undefined ? 0 : Math.max(0, now - last - 50);
      last = now;
      frames += 1;
      const before = window.scrollY;
      window.scrollBy({ top: 60, behavior: 'instant' });
      if (window.scrollY === before || frames > 600) {
        resolve(blocked);
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });
}

async function measure(browser, route) {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const scripts = new Set();
    const seen = { jsBytes: 0, totalBytes: 0, requests: 0, thirdParty: 0 };
    session.on('Network.requestWillBeSent', ({ request }) => {
      if (request.url.startsWith('http')) {
        seen.requests += 1;
        seen.thirdParty += new URL(request.url).origin === origin ? 0 : 1;
      }
    });
    session.on('Network.responseReceived', ({ requestId, type }) => {
      if (type === 'Script') {
        scripts.add(requestId);
      }
    });
    session.on(
      'Network.loadingFinished',
      ({ requestId, encodedDataLength }) => {
        seen.totalBytes += encodedDataLength;
        seen.jsBytes += scripts.has(requestId) ? encodedDataLength : 0;
      },
    );
    await session.send('Network.enable');
    await session.send('Network.setCacheDisabled', { cacheDisabled: true });
    await session.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: budgets.network.latencyMs,
      downloadThroughput: (budgets.network.downloadKbps * 1024) / 8,
      uploadThroughput: (budgets.network.uploadKbps * 1024) / 8,
    });
    await session.send('Emulation.setCPUThrottlingRate', {
      rate: budgets.cpuSlowdown,
    });
    await page.addInitScript(observe);
    const response = await page.goto(`${origin}${route}`, {
      waitUntil: 'load',
      timeout: 90_000,
    });
    if (response === null || response.status() !== 200) {
      throw new Error(`${route} answered ${response?.status()}`);
    }
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    await page.waitForTimeout(1000);
    const loaded = await page.evaluate(() => ({ ...window.kitVitals }));
    const network = { ...seen };
    const scrollBlocked = await page.evaluate(scrollToEnd);
    const cls = await page.evaluate(() => window.kitVitals.cls);
    return {
      ...network,
      lazyLcp: loaded.lazyLcp,
      lcp: Math.round(loaded.lcp),
      tbt: Math.round(loaded.tbt),
      scrollBlocked: Math.round(scrollBlocked),
      cls: Math.round(cls * 1000) / 1000,
    };
  } finally {
    await context.close();
  }
}

const errors = [];
const warnings = [];
let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  for (const route of Object.keys(budgets.routes)) {
    const samples = [];
    for (let run = 0; run < runs; run += 1) {
      samples.push(await measure(browser, route));
    }
    const sample = medianSample(samples);
    console.log(
      `check:vitals ${route} (median of ${runs}) ${JSON.stringify(sample)}`,
    );
    const verdict = judge(route, sample, budgets);
    errors.push(...verdict.errors);
    warnings.push(...verdict.warnings);
  }
} catch (error) {
  errors.push(error instanceof Error ? error.message : String(error));
} finally {
  await browser?.close();
  stop();
}

for (const warning of warnings) {
  console.warn(`warning ${warning}`);
}
for (const problem of errors) {
  console.error(`error ${problem}`);
}
if (errors.length > 0) {
  console.error(`check:vitals failed with ${errors.length} problem(s)`);
  process.exit(1);
}
console.log('check:vitals ok');
