import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findDrift, inScope, rewrite } from './starter-drift.mjs';

const FILES = {
  dashboard: { 'scripts/a.ts': 'one\n', 'scripts/b.ts': 'dash\n', 'src/app.ts': 'x' },
  website: { 'scripts/a.ts': 'one\r\n', 'scripts/b.ts': 'site\n', 'src/app.ts': 'y' },
  fullstack: { 'scripts/b.ts': 'site\n' },
};

const MANIFEST = {
  locked: [
    { path: 'scripts/a.ts', starters: ['dashboard', 'website'] },
    { path: 'scripts/b.ts', starters: ['website', 'fullstack'] },
  ],
  different: { 'scripts/b.ts': 'the dashboard has no server' },
};

const without = (key) => ({ ...MANIFEST, [key]: key === 'locked' ? [] : {} });

test('a manifest that matches passes, and line ends do not count', () => {
  assert.deepEqual(findDrift(FILES, MANIFEST), []);
});

test('only tooling, tests, root files and the format module are compared', () => {
  assert.equal(inScope('scripts/x.ts'), true);
  assert.equal(inScope('package.json'), true);
  assert.equal(inScope('src/shared/lib/i18n/format.ts'), true);
  assert.equal(inScope('src/routes/index.tsx'), false);
});

test('a locked copy that changed is reported', () => {
  const changed = { ...FILES, website: { ...FILES.website, 'scripts/a.ts': 'two\n' } };
  assert.match(findDrift(changed, MANIFEST).join('\n'), /scripts\/a\.ts: the copies in dashboard, website drifted/u);
});

test('a removed copy of a locked file is reported', () => {
  const changed = { ...FILES, website: { 'scripts/b.ts': 'site\n' } };
  assert.match(findDrift(changed, MANIFEST).join('\n'), /but a copy is missing/u);
});

test('an unrecorded copy or difference is reported', () => {
  assert.match(findDrift(FILES, without('locked')).join('\n'), /identical in dashboard, website but not locked/u);
  assert.match(findDrift(FILES, without('different')).join('\n'), /no reason is recorded/u);
});

test('stale "different" entries are reported', () => {
  const same = { ...FILES, dashboard: { ...FILES.dashboard, 'scripts/b.ts': 'site\n' } };
  assert.match(findDrift(same, MANIFEST).join('\n'), /every copy is the same now/u);
  const gone = { ...MANIFEST, different: { ...MANIFEST.different, 'scripts/zzz.ts': 'r' } };
  assert.match(findDrift(FILES, gone).join('\n'), /fewer than two starters/u);
});

test('rewrite records the files on disk, keeps reasons and leaves new ones empty', () => {
  assert.deepEqual(rewrite(FILES, MANIFEST), { ...MANIFEST, sameCode: [] });
  assert.deepEqual(rewrite(FILES, {}).different, { 'scripts/b.ts': '' });
});

test('sameCode ignores layout and trailing commas, not code', () => {
  const entry = { path: 'scripts/b.ts', starters: ['dashboard', 'website'] };
  const files = {
    dashboard: { 'scripts/b.ts': 'f(\n  a,\n  b,\n);\n' },
    website: { 'scripts/b.ts': 'f(a, b);\n' },
  };
  const manifest = { locked: [], sameCode: [entry], different: { 'scripts/b.ts': 'formatting' } };
  assert.deepEqual(findDrift(files, manifest), []);
  const changed = { ...files, website: { 'scripts/b.ts': 'f(a, c);\n' } };
  assert.match(findDrift(changed, manifest).join('\n'), /drifted apart \(formatting aside\)/u);
});
