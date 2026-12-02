import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { difference, parseArgs, stripHooks, summarise, wilson } from './ab-eval.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, 'ab-eval.mjs');
const REMINDERS = join(HERE, 'reminders.json');

test('refuses to execute without a cost ceiling', () => {
  assert.throws(() => parseArgs(['--experiment', 'x', '--runs', '3', '--execute']), /max-cost-usd/);
  assert.throws(() => parseArgs(['--experiment', 'x']), /--runs/);
  assert.throws(() => parseArgs(['--experiment', 'x', '--runs', '500']), /--runs/);
});

test('removes only the named hooks and rejects a name that matches nothing', () => {
  const config = {
    hooks: {
      Start: [{ hooks: [{ command: '"x"/scripts/a.sh' }, { command: '"x"/scripts/b.sh' }] }],
      Stop: [{ hooks: [{ command: '"x"/scripts/a.sh' }] }],
    },
  };
  assert.deepEqual(stripHooks(config, ['a.sh']).hooks, { Start: [{ hooks: [{ command: '"x"/scripts/b.sh' }] }] });
  assert.throws(() => stripHooks(config, ['c.sh']), /c\.sh/);
});

test('wilson interval and difference', () => {
  const half = wilson(15, 30);
  assert.ok(Math.abs(half.low - 0.3315) < 0.001);
  assert.ok(Math.abs(half.high - 0.6685) < 0.001);
  assert.equal(wilson(0, 0), null);
  const gap = difference(wilson(27, 30), wilson(12, 30));
  assert.ok(gap.low > 0 && gap.high < 1);
});

test('errored runs are counted apart', () => {
  const summary = summarise({
    cases: [{ arms: { with: [{ passed: true, costUsd: 0.1 }, { passed: false, costUsd: 0.1 }, { passed: false, error: 'auth' }] } }],
  });
  assert.equal(summary.graded, 2);
  assert.equal(summary.passed, 1);
  assert.equal(summary.errored, 1);
});

test('the default is a plan: no claude call', () => {
  const run = spawnSync(process.execPath, [SCRIPT, '--experiment', REMINDERS, '--runs', '3'], {
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_BIN: join(HERE, 'does-not-exist') },
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /nothing was spent/);
});

test('dry run end to end with a stand-in claude', () => {
  const box = mkdtempSync(join(tmpdir(), 'kit-ab-test-'));
  try {
    const fake = join(box, 'claude.mjs');
    writeFileSync(
      fake,
      `import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];
const hooks = readFileSync(join(args[2], 'hooks', 'hooks.json'), 'utf8');
const reminded = hooks.includes('session-context.sh');
appendFileSync(${JSON.stringify(join(box, 'calls.log'))}, JSON.stringify({ reminded, cap: value('--max-cost-usd') }) + '\\n');
writeFileSync(value('--json'), JSON.stringify({ cases: [{ arms: { with: [{ passed: reminded, costUsd: 0.01 }] } }] }));
`,
    );
    const run = spawnSync(
      process.execPath,
      [SCRIPT, '--experiment', REMINDERS, '--runs', '1', '--execute', '--max-cost-usd', '1', '--out', join(box, 'out')],
      { encoding: 'utf8', env: { ...process.env, CLAUDE_BIN: fake } },
    );
    assert.equal(run.status, 0, run.stderr);
    const calls = readFileSync(join(box, 'calls.log'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert.deepEqual(calls, [
      { reminded: true, cap: '0.5' },
      { reminded: false, cap: '0.5' },
    ]);
    assert.match(readFileSync(join(box, 'out', 'report.md'), 'utf8'), /with-reminders \| 1\/1/);
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
});
