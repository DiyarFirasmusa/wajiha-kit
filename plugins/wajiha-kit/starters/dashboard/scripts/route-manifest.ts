// The route manifest: every route the app has, read from the file names in src/routes (TanStack Router's file
// conventions). The Playwright route sweep must cover every page in it; route-coverage.test.ts fails when a new
// route has no entry, so a page cannot be added and silently never opened.
//   node scripts/route-manifest.ts     prints the manifest as JSON
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export type RouteKind = 'page' | 'layout' | 'splat' | 'resource';

export interface RouteEntry {
  /** Path under src/routes, with forward slashes. */
  file: string;
  /** The URL path, with ":name" for params and "*" for a splat. */
  path: string;
  kind: RouteKind;
  params: string[];
}

const ROUTE_FILE = /\.tsx?$/u;

/** "a.b" splits into two segments, "robots[.]txt" stays one with a literal dot. */
function flatParts(segment: string): string[] {
  return segment
    .split(/\.(?![^[]*\])/u)
    .map((part) => part.replaceAll('[.]', '.'));
}

/** "$" is the splat, "$id" a param, and a trailing underscore only changes the nesting. */
function segmentName(part: string): string {
  if (part === '$') {
    return '*';
  }
  return part.replace(/^\$/u, ':').replace(/_$/u, '');
}

function stemOf(file: string): string {
  return file.replace(ROUTE_FILE, '');
}

function isRouteFile(file: string): boolean {
  const name = file.split('/').at(-1) ?? '';
  return (
    ROUTE_FILE.test(name) &&
    !name.includes('.test.') &&
    !name.startsWith('__root') &&
    !file.split('/').some((part) => part.startsWith('-'))
  );
}

export function buildManifest(files: readonly string[]): RouteEntry[] {
  const routeFiles = files.filter((file) => isRouteFile(file)).toSorted();
  const stems = routeFiles.map((file) => stemOf(file));
  return routeFiles.map((file) => {
    const stem = stemOf(file);
    const parts = stem.split('/').flatMap((part) => flatParts(part));
    const last = parts.at(-1) ?? '';
    // "route.tsx", or "x.tsx" next to an "x/" folder with routes in it, wraps its children: not a page.
    const isLayout =
      last === 'route' || stems.some((other) => other.startsWith(`${stem}/`));
    const visible = parts
      .filter((part, index) => {
        const final = index === parts.length - 1;
        const group = part.startsWith('(') && part.endsWith(')');
        return (
          !group &&
          !part.startsWith('_') &&
          !(final && (part === 'index' || part === 'route'))
        );
      })
      .map((part) => segmentName(part));
    const path = `/${visible.join('/')}`;
    const params = visible
      .filter((part) => part.startsWith(':'))
      .map((part) => part.slice(1));
    let kind: RouteKind = 'page';
    if (isLayout) {
      kind = 'layout';
    } else if (visible.includes('*')) {
      kind = 'splat';
    } else if (file.endsWith('.ts')) {
      kind = 'resource';
    }
    return { file, path, kind, params };
  });
}

export function readRouteFiles(routesDir: string): string[] {
  return readdirSync(routesDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(routesDir, join(entry.parentPath, entry.name))
        .split(sep)
        .join('/'),
    );
}

export function loadManifest(
  routesDir = join(import.meta.dirname, '../src/routes'),
): RouteEntry[] {
  return buildManifest(readRouteFiles(routesDir));
}

if (process.argv[1] === import.meta.filename) {
  console.log(JSON.stringify(loadManifest(), null, 2));
}
