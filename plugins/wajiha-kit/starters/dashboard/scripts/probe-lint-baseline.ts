// Proves the baseline lint rules still fire: the test-quality rules (an assertion in every test, nothing focused,
// skipped or commented out, no weak matchers) and the raw-HTML ban. It writes small bad files into a temporary
// folder (.lint-baseline-probe, removed afterwards), lints them with the real config and fails unless every bad
// file is reported with the rule it targets and the clean file stays clean. A rule nobody probes can quietly stop
// firing (a renamed rule, a wrong glob); this is the check that notices. Run: npm run lint:probe.
// Node strips the types: keep this file erasable-syntax only.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const PROBE = join(ROOT, '.lint-baseline-probe');
const OXLINT = join(ROOT, 'node_modules', 'oxlint', 'bin', 'oxlint');

const TEST_HEAD = "import { describe, expect, it } from 'vitest';\n";

// [file, source, the rule it must trigger, or null when it must stay clean]
const CASES: [string, string, string | null][] = [
  [
    'no-assert.test.ts',
    `${TEST_HEAD}it('does nothing', () => {\n  const a = 1 + 1;\n  void a;\n});\n`,
    'expect-expect',
  ],
  [
    'focused.test.ts',
    `${TEST_HEAD}it.only('is alone', () => {\n  expect(1).toBe(1);\n});\n`,
    'no-focused-tests',
  ],
  [
    'skipped.test.ts',
    `${TEST_HEAD}it.skip('is skipped', () => {\n  expect(1).toBe(1);\n});\n`,
    'no-disabled-tests',
  ],
  [
    'commented.test.ts',
    `${TEST_HEAD}// it('was a test', () => {\n//   expect(1).toBe(1);\n// });\ndescribe('x', () => {\n  it('y', () => {\n    expect(1).toBe(1);\n  });\n});\n`,
    'no-commented-out-tests',
  ],
  [
    'truthy.test.ts',
    `${TEST_HEAD}it('is weak', () => {\n  expect('a').toBeTruthy();\n});\n`,
    'no-restricted-matchers',
  ],
  [
    'defined.test.ts',
    `${TEST_HEAD}it('is weak', () => {\n  expect('a').toBeDefined();\n});\n`,
    'no-restricted-matchers',
  ],
  [
    'not-undefined.test.ts',
    `${TEST_HEAD}it('is weak', () => {
  expect('a').not.toBeUndefined();
});
`,
    'no-restricted-matchers',
  ],
  [
    'conditional.test.ts',
    `${TEST_HEAD}it('is conditional', () => {\n  const a = Math.random();\n  if (a > 2) {\n    expect(a).toBe(3);\n  }\n  expect(1).toBe(1);\n});\n`,
    'no-conditional-expect',
  ],
  [
    'raw-html.tsx',
    'export function Raw({ html }: { html: string }) {\n  return <div dangerouslySetInnerHTML={{ __html: html }} />;\n}\n',
    'no-danger',
  ],
  [
    'clean.test.ts',
    `${TEST_HEAD}describe('clean', () => {\n  it('asserts something exact', () => {\n    expect(1 + 1).toBe(2);\n  });\n});\n`,
    null,
  ],
];

function lint(file: string): string {
  const run = spawnSync(
    process.execPath,
    [OXLINT, '--deny-warnings', '--format=json', file],
    { cwd: ROOT, encoding: 'utf8' },
  );
  return run.stdout + run.stderr;
}

const failures: string[] = [];
rmSync(PROBE, { recursive: true, force: true });
mkdirSync(PROBE, { recursive: true });
try {
  for (const [name, source, rule] of CASES) {
    const file = join(PROBE, name);
    writeFileSync(file, source);
    const out = lint(file);
    if (rule === null) {
      if (/"code"/.test(out)) {
        failures.push(`${name}: a clean file was reported:\n${out}`);
      }
    } else if (!out.includes(`(${rule})`)) {
      failures.push(`${name}: the rule "${rule}" did not fire`);
    }
  }
} finally {
  rmSync(PROBE, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`lint baseline probe FAILED:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`lint baseline probe: ${CASES.length} cases ok`);
