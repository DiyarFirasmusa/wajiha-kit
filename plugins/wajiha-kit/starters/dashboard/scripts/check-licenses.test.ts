import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { licenceOk, licenceProblems, type Lock } from './check-licenses.ts';

const lock = (
  packages: Record<string, { license?: unknown; dev?: boolean }>,
): Lock => ({
  packages: { '': { license: 'MIT' }, ...packages },
});

describe('licenceOk', () => {
  it('accepts permissive, MPL, OFL and attribution licences', () => {
    for (const id of [
      'MIT',
      'ISC',
      'Apache-2.0',
      'BSD-3-Clause',
      'MPL-2.0',
      'OFL-1.1',
      'CC-BY-4.0',
      '0BSD',
    ]) {
      expect(licenceOk(id, false), id).toBe(true);
    }
  });

  it('takes an OR when one side is allowed and an AND only when both are', () => {
    expect(licenceOk('(MIT OR GPL-3.0-only)', false)).toBe(true);
    expect(licenceOk('MIT AND GPL-3.0-only', false)).toBe(false);
    expect(licenceOk('Apache-2.0 AND MIT', false)).toBe(true);
    expect(licenceOk('MIT AND ISC AND BSD-3-Clause', false)).toBe(true);
  });

  it('lets the functional source licence through for a development dependency only', () => {
    expect(licenceOk('FSL-1.1-MIT', true)).toBe(true);
    expect(licenceOk('FSL-1.1-MIT', false)).toBe(false);
  });
});

describe('licenceProblems', () => {
  it('has none for a lockfile of allowed licences', () => {
    expect(
      licenceProblems(
        lock({
          'node_modules/a': { license: 'MIT' },
          'node_modules/b': { license: 'ISC' },
        }),
      ),
    ).toEqual([]);
  });

  it('refuses a copyleft licence by name', () => {
    expect(
      licenceProblems(lock({ 'node_modules/a': { license: 'GPL-3.0-only' } })),
    ).toEqual([
      {
        name: 'a',
        license: 'GPL-3.0-only',
        why: 'is a licence this project may not ship',
      },
    ]);
    expect(
      licenceProblems(
        lock({ 'node_modules/b': { license: 'AGPL-3.0-or-later' } }),
      ),
    ).toHaveLength(1);
    expect(
      licenceProblems(lock({ 'node_modules/c': { license: 'LGPL-2.1' } })),
    ).toHaveLength(1);
  });

  it('refuses a package with no licence', () => {
    expect(licenceProblems(lock({ 'node_modules/@scope/a': {} }))).toEqual([
      {
        name: '@scope/a',
        license: '(none)',
        why: 'has no licence in the lockfile',
      },
    ]);
  });

  it('refuses a licence it has not been told about, and says where to add it', () => {
    const [problem] = licenceProblems(
      lock({ 'node_modules/a': { license: 'Zlib' } }),
    );
    expect(problem?.why).toContain('scripts/check-licenses.ts');
  });

  it('refuses a shipped functional-source package but not a development one', () => {
    expect(
      licenceProblems(
        lock({ 'node_modules/a': { license: 'FSL-1.1-MIT', dev: true } }),
      ),
    ).toEqual([]);
    expect(
      licenceProblems(lock({ 'node_modules/a': { license: 'FSL-1.1-MIT' } }))[0]
        ?.why,
    ).toContain('development dependency only');
  });

  it('names a nested package by its own folder, and skips the project and linked entries', () => {
    const problems = licenceProblems({
      packages: {
        '': { license: 'UNLICENSED' },
        'node_modules/a/node_modules/b': { license: 'Zlib' },
        'node_modules/c': { license: 'GPL-2.0', link: true } as never,
      },
    });
    expect(problems.map((problem) => problem.name)).toEqual(['b']);
  });
});

describe('this project', () => {
  it('ships only licences it allows', () => {
    const real: Lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
    expect(licenceProblems(real)).toEqual([]);
  });
});
