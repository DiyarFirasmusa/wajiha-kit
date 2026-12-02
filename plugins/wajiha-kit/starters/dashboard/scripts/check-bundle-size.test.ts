import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const made: string[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

/** A fake build: index.html naming the given files; `bytes` of random (incompressible) data each. */
function fakeBuild(files: Record<string, number>): string {
  const dist = mkdtempSync(join(tmpdir(), 'bundle-'));
  made.push(dist);
  mkdirSync(join(dist, 'assets'));
  const tags = Object.entries(files).map(([name, bytes]) => {
    writeFileSync(join(dist, 'assets', name), randomBytes(bytes));
    return name.endsWith('.css')
      ? `<link rel="stylesheet" href="/assets/${name}">`
      : `<script type="module" src="/assets/${name}"></script>`;
  });
  writeFileSync(
    join(dist, 'index.html'),
    `<html><head>${tags.join('')}</head></html>`,
  );
  return dist;
}

function addLazy(dist: string, name: string, bytes: number): string {
  writeFileSync(join(dist, 'assets', name), randomBytes(bytes));
  return dist;
}

function run(dist: string) {
  const result = spawnSync(
    process.execPath,
    ['scripts/check-bundle-size.mjs'],
    {
      encoding: 'utf8',
      env: { ...process.env, BUNDLE_DIST: dist },
    },
  );
  return { code: result.status, out: result.stdout + result.stderr };
}

describe('check:bundle', () => {
  it('passes a first load inside the budget', () => {
    const { code, out } = run(
      fakeBuild({ 'index-aaaaaaaa.js': 5_000, 'x-bbbbbbbb.js': 100_000 }),
    );
    expect(out).toContain('first load is within budget');
    expect(code).toBe(0);
  });

  it('fails when the whole first load is over the budget', () => {
    const { code, out } = run(
      fakeBuild({ 'index-aaaaaaaa.js': 5_000, 'big-bbbbbbbb.js': 400_000 }),
    );
    expect(out).toContain('is over the budget');
    expect(code).toBe(1);
  });

  it('fails when the entry chunk alone is over the budget', () => {
    const { code, out } = run(fakeBuild({ 'index-aaaaaaaa.js': 20_000 }));
    expect(out).toContain('entry');
    expect(code).toBe(1);
  });

  it('fails when the chart library is in the first load', () => {
    const { code, out } = run(
      fakeBuild({
        'index-aaaaaaaa.js': 5_000,
        'vendor-recharts-cccccccc.js': 10_000,
      }),
    );
    expect(out).toContain('vendor-recharts');
    expect(code).toBe(1);
  });

  it('fails when there is no entry chunk, so the check cannot be passed by accident', () => {
    const { code, out } = run(fakeBuild({ 'other-aaaaaaaa.js': 5_000 }));
    expect(out).toContain('entry chunk');
    expect(code).toBe(1);
  });

  it.each([
    ['reports-aaaaaaaa.js', 60_000],
    ['vendor-recharts-aaaaaaaa.js', 130_000],
    ['extra-aaaaaaaa.css', 60_000],
  ])('fails when the lazy file %s is over its budget', (name, bytes) => {
    const dist = addLazy(
      fakeBuild({ 'index-aaaaaaaa.js': 5_000 }),
      name,
      bytes,
    );
    const { code, out } = run(dist);
    expect(out).toContain('budget of');
    expect(code).toBe(1);
  });

  it('fails when a built font face has no font-display', () => {
    const dist = fakeBuild({ 'index-aaaaaaaa.js': 5_000 });
    writeFileSync(
      join(dist, 'assets', 'fonts-aaaaaaaa.css'),
      "@font-face{font-family:'A'}",
    );
    const { code, out } = run(dist);
    expect(out).toContain('without font-display');
    expect(code).toBe(1);
  });
});
