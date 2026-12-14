// The pages the route sweep opens. Plain data, so the unit test of route coverage can read it.

// The first warehouse of src/shared/mocks/seed (warehouseId(0)); importing the seed would pull browser code into the
// unit test. If the seed changes, the sweep of this page fails on its heading.
const WAREHOUSE_ID = '000000a0-0000-4000-8000-000000000001';

/** Every page the route sweep opens; `route` is the entry of scripts/route-manifest.ts it covers. */
export const PAGES = [
  { name: 'home', path: '/', route: '/' },
  { name: 'attributes', path: '/attributes', route: '/attributes' },
  { name: 'categories', path: '/categories', route: '/categories' },
  { name: 'suppliers', path: '/suppliers', route: '/suppliers' },
  {
    name: 'units of measure',
    path: '/units-of-measure',
    route: '/units-of-measure',
  },
  { name: 'warehouses', path: '/warehouses', route: '/warehouses' },
  {
    name: 'warehouse',
    path: `/warehouses/${WAREHOUSE_ID}`,
    route: '/warehouses/:warehouseId',
  },
] as const;

/** Pages a signed-out visitor sees. */
export const OPEN_PAGES = [
  { name: 'login', path: '/login', route: '/login' },
  { name: '401', path: '/401', route: '/401' },
  { name: '403', path: '/403', route: '/403' },
  { name: '404', path: '/404', route: '/404' },
  { name: '500', path: '/500', route: '/500' },
] as const;

/** Every route the sweeps open. */
export const SWEPT_ROUTES: string[] = [...PAGES, ...OPEN_PAGES].map(
  (page) => page.route,
);

/** Page routes the sweep does not open, each with the spec that does. */
export const COVERED_ELSEWHERE: Record<string, string> = {};
