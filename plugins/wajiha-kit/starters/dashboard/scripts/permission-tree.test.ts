import { describe, expect, it } from 'vitest';
import {
  findProblems,
  loadProject,
  parseNav,
  parsePerms,
  parseRoute,
  rawPermissionStrings,
  renderTree,
  routePath,
  type Project,
} from './permission-tree.ts';

const NAV = `
export const NAV_HOME = { to: '/', labelKey: 'nav.dashboard' };
export const NAV_GROUPS = [
  { id: 'products', items: [
    { to: '/suppliers', permission: PERMS.supplier.view },
  ] },
  { id: 'stock', permission: PERMS.warehouse.view, items: [
    { to: '/warehouses' },
  ] },
];`;

const PERMS_TEXT = `export const PERMS = {
  supplier: {
    view: 'supplier:read',
    create: 'supplier:create',
  },
  warehouse: {
    view: 'warehouse:read',
  },
} as const;`;

const USED = 'PERMS.supplier.view PERMS.supplier.create PERMS.warehouse.view';

function project(overrides: Partial<Project> = {}): Project {
  return {
    routes: [
      { path: '/', guards: [] },
      { path: '/suppliers', guards: ['supplier.view'] },
      { path: '/warehouses', guards: ['warehouse.view'] },
    ],
    nav: parseNav(NAV),
    perms: parsePerms(PERMS_TEXT),
    sources: [{ file: 'src/a.ts', text: USED }],
    ...overrides,
  };
}

describe('parsing', () => {
  it('turns a route file name into its path', () => {
    expect(routePath('index.tsx')).toBe('/');
    expect(routePath('categories/index.tsx')).toBe('/categories');
    expect(routePath('warehouses/$warehouseId.tsx')).toBe(
      '/warehouses/$warehouseId',
    );
  });

  it('reads every guard in a route file', () => {
    const route = parseRoute(
      'a/index.tsx',
      'beforeLoad: () => { requirePermission(PERMS.a.view); }',
    );
    expect(route).toEqual({ path: '/a', guards: ['a.view'] });
  });

  it('reads groups, items and their permissions from the menu config', () => {
    const nav = parseNav(NAV);
    expect(nav.groups).toEqual([
      { id: 'products', permissions: [] },
      { id: 'stock', permissions: ['warehouse.view'] },
    ]);
    expect(
      nav.items.map((item) => [item.to, item.group, item.permissions]),
    ).toEqual([
      ['/', null, []],
      ['/suppliers', 'products', ['supplier.view']],
      ['/warehouses', 'stock', []],
    ]);
  });

  it('reads a list of permissions on a menu item', () => {
    const nav = parseNav(
      "{ id: 'g', items: [{ to: '/u', permissions: [PERMS.unit.view, PERMS.unit.update] }] }",
    );
    expect(nav.items[0]?.permissions).toEqual(['unit.view', 'unit.update']);
  });

  it('reads the PERMS keys', () => {
    expect(parsePerms(PERMS_TEXT)).toEqual({
      supplier: ['view', 'create'],
      warehouse: ['view'],
    });
  });

  it('finds raw permission strings and nothing else', () => {
    expect(
      rawPermissionStrings(
        `can('supplier:read') && x === "unit_of_measure:update"`,
      ),
    ).toEqual(['supplier:read', 'unit_of_measure:update']);
    expect(
      rawPermissionStrings("t('nav.suppliers'); const a = 'http://x'; 'a:b'"),
    ).toEqual([]);
  });
});

describe('problems', () => {
  it('has none when the routes, the menu and PERMS agree', () => {
    expect(findProblems(project())).toEqual([]);
  });

  it('flags a page route with no guard, but not the home page', () => {
    const routes = [
      { path: '/', guards: [] },
      { path: '/reports', guards: [] },
    ];
    expect(findProblems(project({ routes }))).toEqual([
      'route /reports has no requirePermission(PERMS.x.y) guard',
    ]);
  });

  it('flags a menu item that shows for a permission its route does not accept', () => {
    const routes = [
      { path: '/', guards: [] },
      { path: '/suppliers', guards: ['supplier.create'] },
      { path: '/warehouses', guards: ['warehouse.view'] },
    ];
    expect(findProblems(project({ routes }))).toEqual([
      'menu item /suppliers shows for supplier.view, but its route needs supplier.create: the link would lead to a 403',
    ]);
  });

  it('flags a menu item with no permission of its own or from its group', () => {
    const nav = parseNav(NAV.replace('permission: PERMS.warehouse.view, ', ''));
    expect(findProblems(project({ nav }))).toEqual([
      'menu item /warehouses has no permission, but its route needs warehouse.view: it shows to everyone',
    ]);
  });

  it('flags a raw permission string, but not in the mock backend or the test fixtures', () => {
    const sources = [
      { file: 'src/a.ts', text: `${USED} if (x === 'supplier:read') {}` },
      { file: 'src/test/fixtures/auth.ts', text: "['supplier:read']" },
      { file: 'src/shared/mocks/seed/roles.ts', text: "['supplier:read']" },
    ];
    expect(findProblems(project({ sources }))).toEqual([
      "src/a.ts: raw permission string 'supplier:read': use PERMS from src/shared/constants/permissions.ts",
    ]);
  });

  it('flags a PERMS key nothing uses', () => {
    const sources = [
      { file: 'src/a.ts', text: 'PERMS.supplier.view PERMS.warehouse.view' },
    ];
    expect(findProblems(project({ sources }))).toEqual([
      'PERMS.supplier.create is never used in src: remove it or write the check',
    ]);
  });
});

describe('this project', () => {
  const real = loadProject();

  it('finds its routes, menu and permissions', () => {
    expect(real.routes.length).toBeGreaterThan(0);
    expect(real.nav.items.length).toBeGreaterThan(0);
    expect(Object.keys(real.perms).length).toBeGreaterThan(0);
  });

  it('has guards, menu and PERMS that agree', () => {
    expect(findProblems(real)).toEqual([]);
  });

  it('prints every route in the tree', () => {
    const tree = renderTree(real);
    for (const route of real.routes) {
      expect(tree).toContain(route.path);
    }
  });
});
