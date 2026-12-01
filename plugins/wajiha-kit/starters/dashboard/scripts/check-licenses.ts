// Fails when a package in package-lock.json has a licence this project may not ship. It reads the lockfile only, so it
// runs offline and the same everywhere. The policy:
//   - allowed: permissive licences (MIT, ISC, Apache-2.0, BSD, 0BSD, BlueOak, Unlicense, CC0, MIT-0), MPL-2.0 (file-level
//     copyleft: fine unmodified), OFL-1.1 (fonts), CC-BY-4.0 (browser data, attribution), Python-2.0;
//   - FSL-1.1-MIT (functional source, not open source) only for a development dependency, never shipped;
//   - refused: GPL, AGPL, LGPL, SSPL, BUSL, Commons Clause, a licence nobody wrote down, or one not listed here
//     (the failure says so: add it to this file in the same commit and say why).
// An SPDX `A OR B` passes when either side does; `A AND B` needs both. Run: npm run check:licenses.
// Node strips the types: keep this file erasable-syntax only.
import { readFileSync } from 'node:fs';
import { sep } from 'node:path';

export const ALLOWED = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'Unlicense',
  'CC0-1.0',
  'MIT-0',
  'MPL-2.0',
  'OFL-1.1',
  'CC-BY-4.0',
  'Python-2.0',
]);
export const DEV_ONLY = new Set(['FSL-1.1-MIT']);
const REFUSED = /GPL|SSPL|BUSL|Commons-Clause|UNLICENSED|^SEE LICENSE/i;

type Entry = { license?: unknown; dev?: boolean; link?: boolean };
export type Lock = { packages?: Record<string, Entry> };
export type Problem = { name: string; license: string; why: string };

/** `(MIT OR CC0-1.0)`, `Apache-2.0 AND MIT` and plain ids. `isDev` lets a development-only licence through. */
export function licenceOk(expression: string, isDev: boolean): boolean {
  const text = expression.replaceAll(/[()]/g, ' ').trim();
  if (/\sOR\s/.test(text)) {
    return text.split(/\sOR\s/).some((part) => licenceOk(part, isDev));
  }
  return text.split(/\sAND\s/).every((part) => {
    const id = part.trim();
    return ALLOWED.has(id) || (isDev && DEV_ONLY.has(id));
  });
}

function textOf(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  return value === undefined || value === null ? '' : JSON.stringify(value);
}

export function licenceProblems(lock: Lock): Problem[] {
  const problems: Problem[] = [];
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    if (path === '' || entry.link === true) {
      continue;
    }
    const name = path.split('node_modules/').at(-1) ?? path;
    const license = textOf(entry.license);
    if (license === '') {
      problems.push({
        name,
        license: '(none)',
        why: 'has no licence in the lockfile',
      });
    } else if (REFUSED.test(license)) {
      problems.push({
        name,
        license,
        why: 'is a licence this project may not ship',
      });
    } else if (!licenceOk(license, entry.dev === true)) {
      const devOnly = license
        .split(/\s(?:AND|OR)\s|[()]/)
        .some((id) => DEV_ONLY.has(id.trim()));
      problems.push({
        name,
        license,
        why: devOnly
          ? 'is allowed for a development dependency only, and it is shipped'
          : 'is not on the list in scripts/check-licenses.ts',
      });
    }
  }
  return problems;
}

if (
  process.argv[1] !== undefined &&
  import.meta.url.endsWith(process.argv[1].split(sep).join('/'))
) {
  const lock: Lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const problems = licenceProblems(lock);
  if (problems.length > 0) {
    console.error(
      `check:licenses FAILED:\n${problems.map((problem) => `- ${problem.name} (${problem.license}) ${problem.why}`).join('\n')}`,
    );
    process.exit(1);
  }
  console.log(
    `check:licenses: ${Object.keys(lock.packages ?? {}).length - 1} packages, all licences allowed`,
  );
}
