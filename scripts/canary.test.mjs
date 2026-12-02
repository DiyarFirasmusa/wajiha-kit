import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bumpToLatest, parseArguments, steps } from './canary.mjs';

test('the latest lane moves React, Vite, TanStack, Tailwind and zod together, and nothing else', () => {
  const { manifest, moved } = bumpToLatest({
    dependencies: { react: '19.0.0', '@tanstack/react-router': '1.0.0', '@tanstack/react-query': '5.0.0', zod: '4.0.0', dompurify: '3.5.0' },
    devDependencies: { vite: '8.0.0', tailwindcss: '4.0.0', typescript: '6.0.0' },
  });
  assert.deepEqual(moved, ['@tanstack/react-query', '@tanstack/react-router', 'react', 'tailwindcss', 'vite', 'zod']);
  assert.equal(manifest.dependencies.dompurify, '3.5.0');
  assert.equal(manifest.devDependencies.typescript, '6.0.0');
  assert.equal(manifest.dependencies.react, 'latest');
});

test('the locked lane installs with npm ci, the latest lane with npm install', () => {
  const locked = steps({ starter: 'website', lane: 'locked', e2e: 'none' });
  assert.deepEqual(
    locked.map(([name]) => name),
    ['install', 'typecheck', 'lint', 'test', 'build'],
  );
  assert.equal(locked[0][1], 'npm ci');
  assert.equal(steps({ starter: 'website', lane: 'latest', e2e: 'none' })[0][1], 'npm install');
});

test('the smoke step runs the tagged tests in Arabic and English', () => {
  const dashboard = steps({ starter: 'dashboard', lane: 'locked', e2e: 'smoke' }).at(-1)[1];
  assert.match(dashboard, /--grep @smoke --project=ar-light --project=en-light/u);
});

test('arguments are checked', () => {
  assert.match(parseArguments(['nope']).error, /must be one of/u);
  assert.match(parseArguments(['website', '--lane', 'weekly']).error, /--lane/u);
  assert.match(parseArguments(['website', '--frobnicate']).error, /unknown option/u);
  assert.equal(parseArguments(['fullstack', '--break']).breakIt, true);
});
