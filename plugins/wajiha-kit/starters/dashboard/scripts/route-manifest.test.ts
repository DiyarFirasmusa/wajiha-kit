import { describe, expect, it } from 'vitest';
import { buildManifest } from './route-manifest';

const paths = (files: string[]): Array<[string, string]> =>
  buildManifest(files).map((entry) => [entry.path, entry.kind]);

describe('route manifest', () => {
  it('maps index, params and splats', () => {
    expect(
      paths(['$locale/index.tsx', '$locale/news/$slug.tsx', '$locale/$.tsx']),
    ).toEqual([
      ['/:locale/*', 'splat'],
      ['/:locale', 'page'],
      ['/:locale/news/:slug', 'page'],
    ]);
  });

  it('treats route.tsx and a file with a same-named folder as layouts', () => {
    expect(
      paths([
        '_app/route.tsx',
        '_app/items/index.tsx',
        '$locale.tsx',
        '$locale/about.tsx',
      ]),
    ).toEqual([
      ['/:locale', 'layout'],
      ['/:locale/about', 'page'],
      ['/items', 'page'],
      ['/', 'layout'],
    ]);
  });

  it('drops pathless segments and groups, and a trailing underscore', () => {
    expect(
      paths([
        '(errors)/403.tsx',
        '$locale_/admin/_shell/settings.tsx',
        '_auth/login/index.tsx',
      ]),
    ).toEqual([
      ['/:locale/admin/settings', 'page'],
      ['/403', 'page'],
      ['/login', 'page'],
    ]);
  });

  it('reads escaped dots as resource files and flat dots as segments', () => {
    expect(paths(['robots[.]txt.ts', 'news.latest.tsx'])).toEqual([
      ['/news/latest', 'page'],
      ['/robots.txt', 'resource'],
    ]);
  });

  it('skips tests, the root and ignored files', () => {
    expect(
      paths(['__root.tsx', 'a.test.tsx', '-parts/x.tsx', 'styles.css']),
    ).toEqual([]);
  });

  it('names the params of a dynamic route', () => {
    expect(buildManifest(['items/$itemId.tsx'])[0]?.params).toEqual(['itemId']);
  });
});
