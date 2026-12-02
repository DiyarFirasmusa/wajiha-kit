// Scaffolds one starter from scratch in a temp folder outside the repo and proves it still builds:
// install, typecheck, lint, unit tests, build, then a Playwright smoke run. The nightly workflow
// (.github/workflows/canary.yml) only calls this script, so the same run works on a developer's machine.
//
//   node scripts/canary.mjs <dashboard|website|fullstack> [--lane locked|latest] [--e2e smoke|none]
//        [--report file.md] [--break] [--keep]
//
// locked  installs exactly what the lockfile says (npm ci). It must be green.
// latest  drops the lockfile and moves React, Vite, TanStack, Tailwind and zod to their "latest" tags.
// --break plants a type error and succeeds only if the run catches it (proof that the canary can fail).
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STARTERS = ['dashboard', 'website', 'fullstack'];

const LATEST = [
  /^react(?:-dom)?$/u,
  /^@types\/react(?:-dom)?$/u,
  /^vite$/u,
  /^@vitejs\//u,
  /^@tanstack\//u,
  /^tailwindcss$/u,
  /^@tailwindcss\//u,
  /^zod$/u,
];

const SMOKE_PROJECTS = {
  dashboard: ['ar-light', 'en-light'],
  website: ['ar-desktop', 'en-desktop'],
  fullstack: ['ar-desktop', 'en-desktop'],
};

/** A copy of package.json with every watched package moved to "latest", and the names that were moved. */
export function bumpToLatest(manifest) {
  const copy = structuredClone(manifest);
  const moved = [];
  for (const group of ['dependencies', 'devDependencies']) {
    for (const name of Object.keys(copy[group] ?? {})) {
      if (LATEST.some((pattern) => pattern.test(name))) {
        copy[group][name] = 'latest';
        moved.push(name);
      }
    }
  }
  return { manifest: copy, moved: moved.sort() };
}

export function parseArguments(argv) {
  const options = { lane: 'locked', e2e: 'smoke', report: null, breakIt: false, keep: false };
  const rest = [...argv];
  options.starter = rest.shift();
  while (rest.length > 0) {
    const flag = rest.shift();
    if (flag === '--lane') {
      options.lane = rest.shift();
    } else if (flag === '--e2e') {
      options.e2e = rest.shift();
    } else if (flag === '--report') {
      options.report = rest.shift();
    } else if (flag === '--break') {
      options.breakIt = true;
    } else if (flag === '--keep') {
      options.keep = true;
    } else {
      return { error: `unknown option ${flag}` };
    }
  }
  if (!STARTERS.includes(options.starter)) {
    return { error: `the starter must be one of ${STARTERS.join(', ')}` };
  }
  if (!['locked', 'latest'].includes(options.lane) || !['smoke', 'none'].includes(options.e2e)) {
    return { error: 'use --lane locked|latest and --e2e smoke|none' };
  }
  return options;
}

/** The commands of one run, in order. */
export function steps({ starter, lane, e2e }) {
  const list = [
    ['install', lane === 'locked' ? 'npm ci' : 'npm install'],
    ['typecheck', 'npm run typecheck'],
    ['lint', 'npm run lint:check'],
    ['test', 'npm test'],
    ['build', 'npm run build'],
  ];
  if (e2e === 'smoke') {
    const projects = SMOKE_PROJECTS[starter].map((name) => `--project=${name}`).join(' ');
    list.push(
      ['browser', `npx playwright install ${process.platform === 'linux' ? '--with-deps ' : ''}chromium`],
      ['e2e smoke', `npx playwright test --grep @smoke ${projects}`],
    );
  }
  return list;
}

function copyStarter(root, starter, target) {
  const base = join(root, 'plugins/wajiha-kit/starters', starter);
  const listed = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], {
    cwd: base,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (listed.status !== 0) {
    throw new Error(`git ls-files failed: ${listed.stderr}`);
  }
  for (const file of listed.stdout.split(/\r?\n/u).filter(Boolean)) {
    mkdirSync(dirname(join(target, file)), { recursive: true });
    copyFileSync(join(base, file), join(target, file));
  }
}

function run(command, cwd, env) {
  const result = spawnSync(command, {
    cwd,
    env,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  process.stdout.write(output);
  return { ok: result.status === 0, output };
}

function report(options, failed, output, moved) {
  const tail = output.split(/\r?\n/u).slice(-200).join('\n');
  return [
    `## Canary failed: ${options.starter}, ${options.lane} lane`,
    '',
    `Step: **${failed}**. Node ${process.version} on ${process.platform}.`,
    moved.length > 0 ? `Moved to latest: ${moved.join(', ')}.` : '',
    '',
    '```text',
    tail.replaceAll('```', "'''"),
    '```',
    '',
  ].join('\n');
}

function main(argv) {
  const options = parseArguments(argv);
  if (options.error !== undefined) {
    console.error(options.error);
    return 2;
  }
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const target = mkdtempSync(join(tmpdir(), `wajiha-canary-${options.starter}-`));
  let moved = [];
  try {
    copyStarter(root, options.starter, target);
    spawnSync('git', ['init', '-q'], { cwd: target });
    if (options.lane === 'latest') {
      const path = join(target, 'package.json');
      const bumped = bumpToLatest(JSON.parse(readFileSync(path, 'utf8')));
      moved = bumped.moved;
      writeFileSync(path, `${JSON.stringify(bumped.manifest, null, 2)}\n`);
      rmSync(join(target, 'package-lock.json'), { force: true });
    }
    if (options.breakIt) {
      writeFileSync(
        join(target, 'src/canary-break.ts'),
        "export const canaryBreak: number = 'a planted type error';\n",
      );
    }
    // Public build-time values only, the same ones the starters' own CI uses; no secret is needed.
    const env = {
      ...process.env,
      CI: '1',
      VITE_SITE_URL: 'https://example.com',
      VITE_ALLOW_INDEXING: 'false',
    };
    for (const [name, command] of steps(options)) {
      console.log(`\n=== canary ${options.starter} (${options.lane}): ${name}: ${command}`);
      const stepEnv = name.startsWith('e2e') ? { ...process.env, CI: '1' } : env;
      const { ok, output } = run(command, target, stepEnv);
      if (!ok) {
        if (options.breakIt && name === 'typecheck') {
          console.log('\nself-test passed: the planted type error was caught');
          return 0;
        }
        console.error(`\n✗ canary ${options.starter}: ${name} failed`);
        if (options.report !== null) {
          writeFileSync(options.report, report(options, name, output, moved));
        }
        return 1;
      }
      if (options.breakIt && name === 'typecheck') {
        console.error('\n✗ self-test failed: the planted type error was not caught');
        return 1;
      }
    }
    console.log(`\ncanary ${options.starter} (${options.lane}): all steps passed`);
    return 0;
  } finally {
    if (options.keep) {
      console.log(`kept ${target}`);
    } else {
      rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    }
  }
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main(process.argv.slice(2)));
}
