// Walks the permission layers of the dashboard and prints them as one tree (menu group, menu item, route, permission),
// then fails on what a test of one layer cannot see:
//   - a page route with no requirePermission(PERMS.x.y) guard (the home page is the one exception);
//   - a menu item whose permission is not one the route's guard accepts (the link shows, the page answers 403),
//     or a menu item to a guarded page that has no permission at all (the link shows to everyone);
//   - a raw permission string such as 'supplier:read' anywhere but src/shared/constants/permissions.ts, src/shared/mocks and src/test;
//   - a PERMS key nothing in src uses (a dead permission, or a check somebody forgot to write).
// The backend still decides; this only keeps the three places that name a permission saying the same thing.
// Run: npm run permissions:tree (the tree, and the problems if any). Part of npm run test through its test file.
// Node strips the types: keep this file erasable-syntax only.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export type RouteInfo = { path: string; guards: string[] };
export type NavInfo = {
  to: string;
  group: string | null;
  permissions: string[];
};
export type NavGroup = { id: string; permissions: string[] };

const PERM = /PERMS\.(\w+)\.(\w+)/g;
const permsIn = (text: string): string[] =>
  [...text.matchAll(PERM)].map((match) => `${match[1]}.${match[2]}`);

/** 'warehouses/$warehouseId.tsx' is '/warehouses/$warehouseId'; 'categories/index.tsx' is '/categories'. */
export function routePath(file: string): string {
  const path = `/${file.replace(/\.tsx$/, '').replace(/(^|\/)index$/, '')}`;
  return path === '/' ? '/' : path.replace(/\/$/, '');
}

export function parseRoute(file: string, text: string): RouteInfo {
  const guards = [
    ...text.matchAll(/requirePermission\(\s*(PERMS\.\w+\.\w+)\s*\)/g),
  ].flatMap((match) => permsIn(match[1] ?? ''));
  return { path: routePath(file), guards };
}

/** Reads the menu config: `id:` opens a group, `to:` an item, `permission:` / `permissions:` belong to the nearest one. */
export function parseNav(text: string): {
  groups: NavGroup[];
  items: NavInfo[];
} {
  const groups: NavGroup[] = [];
  const items: NavInfo[] = [];
  const token =
    /\b(id|to|permissions?):\s*('[^']*'|PERMS\.\w+\.\w+|\[[^\]]*\])/g;
  let group: NavGroup | null = null;
  let item: NavInfo | null = null;
  for (const match of text.matchAll(token)) {
    const [, key, value = ''] = match;
    if (key === 'id') {
      group = { id: value.slice(1, -1), permissions: [] };
      groups.push(group);
      item = null;
    } else if (key === 'to') {
      item = {
        to: value.slice(1, -1),
        group: group?.id ?? null,
        permissions: [],
      };
      items.push(item);
    } else if (item === null) {
      group?.permissions.push(...permsIn(value));
    } else {
      item.permissions.push(...permsIn(value));
    }
  }
  return { groups, items };
}

/** `{ supplier: ['view', 'create'] }` from the PERMS object. */
export function parsePerms(text: string): Record<string, string[]> {
  const body = text.slice(text.indexOf('export const PERMS'));
  const found: Record<string, string[]> = {};
  let resource = '';
  for (const line of body.split('\n')) {
    const open = /^ {2}(\w+): \{$/.exec(line);
    const key = /^ {4}(\w+): '[^']+',?$/.exec(line);
    if (open) {
      resource = open[1] ?? '';
      found[resource] = [];
    } else if (key && resource) {
      found[resource]?.push(key[1] ?? '');
    }
  }
  return found;
}

export function rawPermissionStrings(source: string): string[] {
  const raw =
    /['"`]([a-z][a-z_]*:(?:read|create|update|delete|view|write|manage|export))['"`]/g;
  return [...source.matchAll(raw)].map((match) => match[1] ?? '');
}

export type Project = {
  routes: RouteInfo[];
  nav: { groups: NavGroup[]; items: NavInfo[] };
  perms: Record<string, string[]>;
  /** every non-test source file under src/ except the permissions file: path and text. */
  sources: { file: string; text: string }[];
};

// The mock backend and the test fixtures issue tokens, so they carry the backend's strings on purpose.
const mintsTokens = (file: string): boolean =>
  file.startsWith('src/test/') || file.startsWith('src/shared/mocks/');
const describe = (permissions: string[]): string =>
  permissions.length > 0 ? permissions.join(', ') : 'signed in only';

export function findProblems(project: Project): string[] {
  const problems: string[] = [];
  const guards = new Map(
    project.routes.map((route) => [route.path, route.guards]),
  );
  for (const route of project.routes) {
    if (route.path !== '/' && route.guards.length === 0) {
      problems.push(
        `route ${route.path} has no requirePermission(PERMS.x.y) guard`,
      );
    }
  }
  const groupPermissions = new Map(
    project.nav.groups.map((group) => [group.id, group.permissions]),
  );
  for (const item of project.nav.items) {
    const guard = guards.get(item.to);
    if (guard === undefined || item.to === '/') {
      continue;
    }
    const shownFor =
      item.permissions.length > 0
        ? item.permissions
        : (groupPermissions.get(item.group ?? '') ?? []);
    if (shownFor.length === 0) {
      problems.push(
        `menu item ${item.to} has no permission, but its route needs ${guard.join(' + ')}: it shows to everyone`,
      );
      continue;
    }
    for (const permission of shownFor) {
      if (!guard.includes(permission)) {
        problems.push(
          `menu item ${item.to} shows for ${permission}, but its route needs ${guard.join(' + ')}: the link would lead to a 403`,
        );
      }
    }
  }
  for (const { file, text } of project.sources.filter(
    (source) => !mintsTokens(source.file),
  )) {
    for (const raw of rawPermissionStrings(text)) {
      problems.push(
        `${file}: raw permission string '${raw}': use PERMS from src/shared/constants/permissions.ts`,
      );
    }
  }
  const everything = project.sources.map((source) => source.text).join('\n');
  for (const [resource, keys] of Object.entries(project.perms)) {
    for (const key of keys) {
      if (!new RegExp(`PERMS\\.${resource}\\.${key}\\b`).test(everything)) {
        problems.push(
          `PERMS.${resource}.${key} is never used in src: remove it or write the check`,
        );
      }
    }
  }
  return problems;
}

export function renderTree(project: Project): string {
  const lines: string[] = ['permission tree'];
  const guards = new Map(
    project.routes.map((route) => [route.path, route.guards]),
  );
  const home = project.nav.items.filter((item) => item.group === null);
  for (const item of home) {
    lines.push(`  ${item.to}  [${describe(guards.get(item.to) ?? [])}]`);
  }
  for (const group of project.nav.groups) {
    lines.push(`  menu group ${group.id}  [${describe(group.permissions)}]`);
    for (const item of project.nav.items.filter(
      (entry) => entry.group === group.id,
    )) {
      lines.push(
        `    ${item.to}  menu: [${describe(item.permissions)}]  route: [${describe(guards.get(item.to) ?? [])}]`,
      );
    }
  }
  const inMenu = new Set(project.nav.items.map((item) => item.to));
  for (const route of project.routes.filter(
    (entry) => !inMenu.has(entry.path),
  )) {
    lines.push(
      `  ${route.path}  (not in the menu)  route: [${describe(route.guards)}]`,
    );
  }
  return lines.join('\n');
}

function walk(folder: string, found: string[] = []): string[] {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      walk(path, found);
    } else {
      found.push(path);
    }
  }
  return found;
}

export function loadProject(root: string = process.cwd()): Project {
  const src = join(root, 'src');
  const appRoutes = join(src, 'routes', '_app');
  const routes = walk(appRoutes)
    .filter(
      (file) =>
        file.endsWith('.tsx') &&
        !file.endsWith('.test.tsx') &&
        !/[\\/]route\.tsx$/.test(file),
    )
    .map((file) =>
      parseRoute(
        relative(appRoutes, file).split(sep).join('/'),
        readFileSync(file, 'utf8'),
      ),
    );
  const permissionsFile = join(src, 'shared', 'constants', 'permissions.ts');
  const sources = walk(src)
    .filter(
      (file) =>
        /\.tsx?$/.test(file) &&
        !/\.test\.tsx?$/.test(file) &&
        file !== permissionsFile,
    )
    .filter((file) => !file.endsWith('routeTree.gen.ts'))
    .map((file) => ({
      file: relative(root, file).split(sep).join('/'),
      text: readFileSync(file, 'utf8'),
    }));
  return {
    routes,
    nav: parseNav(
      readFileSync(
        join(src, 'layout', 'dashboard', 'sidebar', 'config', 'nav-config.ts'),
        'utf8',
      ),
    ),
    perms: parsePerms(readFileSync(permissionsFile, 'utf8')),
    sources,
  };
}

if (
  process.argv[1] !== undefined &&
  import.meta.url.endsWith(process.argv[1].split(sep).join('/'))
) {
  const project = loadProject();
  console.log(renderTree(project));
  const problems = findProblems(project);
  if (problems.length > 0) {
    console.error(`\npermission tree FAILED:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log('\npermission tree ok: guards, menu and PERMS agree');
}
