import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const TASKS = {
  mutation: {
    packages: {
      '@stryker-mutator/core': '10.1.1',
      '@stryker-mutator/vitest-runner': '10.1.1',
    },
    bin: 'node_modules/@stryker-mutator/core/bin/stryker.js',
    args: ['run'],
  },
  types: {
    packages: { 'oxlint-tsgolint': '7.0.2009' },
    bin: 'node_modules/oxlint/bin/oxlint',
    args: ['--type-aware', '-c', 'oxlint.type-aware.config.ts'],
  },
} as const;

const [name, ...extra] = process.argv.slice(2);

if (name !== 'mutation' && name !== 'types') {
  console.error('usage: node scripts/optional-tool.ts mutation|types');
  process.exit(64);
}

const task = TASKS[name];
const wanted = Object.entries(task.packages);

if (wanted.some(([pkg]) => !existsSync(`node_modules/${pkg}/package.json`))) {
  const specs = wanted.map(([pkg, version]) => `${pkg}@${version}`).join(' ');
  console.error(
    `This check is opt-in and its tool is not installed. Run:\n\n  npm i --no-save ${specs}\n\nUse npm i -D instead to keep it in package.json.`,
  );
  process.exit(1);
}

const run = spawnSync(process.execPath, [task.bin, ...task.args, ...extra], {
  stdio: 'inherit',
});
process.exit(run.status ?? 1);
