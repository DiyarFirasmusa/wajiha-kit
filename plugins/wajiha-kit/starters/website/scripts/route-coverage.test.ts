// A page that exists in src/routes is opened by the Playwright route sweep, or named with the spec that opens it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COVERED_ELSEWHERE, SWEPT_ROUTES } from '../e2e/fixtures/app';
import { loadManifest } from './route-manifest';

const pageRoutes = loadManifest()
  .filter((entry) => entry.kind === 'page')
  .map((entry) => entry.path);

describe('route coverage', () => {
  it('opens every page route', () => {
    const missing = pageRoutes.filter(
      (path) => !SWEPT_ROUTES.includes(path) && !(path in COVERED_ELSEWHERE),
    );
    expect(
      missing,
      'add these to the page lists in e2e/fixtures/app.ts (with a sample for each param)',
    ).toEqual([]);
  });

  it('lists no route that does not exist', () => {
    const stale = [...SWEPT_ROUTES, ...Object.keys(COVERED_ELSEWHERE)].filter(
      (path) => !pageRoutes.includes(path),
    );
    expect(stale).toEqual([]);
  });

  it('points covered-elsewhere routes at a spec that exists', () => {
    const missing = Object.values(COVERED_ELSEWHERE).filter(
      (spec) => !existsSync(join(import.meta.dirname, '..', spec)),
    );
    expect(missing).toEqual([]);
  });
});
