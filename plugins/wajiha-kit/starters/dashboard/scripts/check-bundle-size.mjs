// Size budget for the first load of the app, checked against the production build (run "npm run build" first).
// It reads dist/index.html, adds up the gzip size of every script, preload and stylesheet it names, and fails when
//   - that total is over TOTAL, or the entry chunk alone is over ENTRY, or
//   - the chart library (recharts) reached the first load: they belong to the pages that use them.
// Run: npm run check:bundle. When you add a real feature and the budget is hit on purpose, raise the number in the
// same commit and say why. The suggested number printed next to the measure is "measured + 4%, rounded up to 1,000 B".
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { HEADROOM, suggestBudget } from './budget.ts';

const DIST = process.env.BUNDLE_DIST ?? 'dist';
/** Largest allowed gzip bytes: measured on the starter (312.7 KB first load, 8.4 KB entry) plus 4%. */
const BUDGET = { total: 334_000, entry: 9_000 };
const LAZY_ONLY = ['vendor-recharts'];
const CSS_BUDGET = 50_000;
const ROUTE_CHUNK_BUDGET = 50_000;
const VENDOR_CHUNK_BUDGET = { 'vendor-recharts': 119_000 };

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('check:bundle: no build found. Run "npm run build" first.');
  process.exit(1);
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const assets = new Set();
for (const pattern of [
  /<script[^>]+src="([^"]+)"/g,
  /<link[^>]+href="([^"]+\.(?:js|css))"/g,
]) {
  for (const match of html.matchAll(pattern)) {
    if (match[1].startsWith('/assets/')) {
      assets.add(match[1]);
    }
  }
}

const problems = [];
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
let total = 0;
let entry = 0;
for (const url of assets) {
  const file = join(DIST, url);
  if (!existsSync(file)) {
    problems.push(`${url} is named by index.html but is not in ${DIST}`);
    continue;
  }
  const size = gzipSync(readFileSync(file), { level: 9 }).length;
  total += size;
  if (/\/index-[^/]+\.js$/.test(url)) {
    entry = Math.max(entry, size);
  }
  if (process.env.CHECK_BUNDLE_VERBOSE === '1') {
    console.log(`  ${String(size).padStart(7)}  ${url}`);
  }
  for (const name of LAZY_ONLY) {
    if (url.includes(name)) {
      problems.push(
        `${url} is in the first load: ${name} belongs to the pages that use it (lazy import)`,
      );
    }
  }
}

let css = 0;
let lazy = 0;
for (const name of readdirSync(join(DIST, 'assets'))) {
  if (!/\.(js|css)$/.test(name)) {
    continue;
  }
  const bytes = readFileSync(join(DIST, 'assets', name));
  const size = gzipSync(bytes, { level: 9 }).length;
  if (name.endsWith('.css')) {
    const text = bytes.toString('utf8');
    for (const face of text.matchAll(/@font-face\s*\{[^}]*\}/g)) {
      if (!face[0].includes('font-display')) {
        problems.push(`${name}: @font-face without font-display`);
      }
    }
    css += size;
  } else if (!assets.has(`/assets/${name}`)) {
    lazy += 1;
    const vendor = Object.entries(VENDOR_CHUNK_BUDGET).find(([prefix]) =>
      name.startsWith(prefix),
    );
    const limit = vendor?.[1] ?? ROUTE_CHUNK_BUDGET;
    if (size > limit) {
      problems.push(
        `${name}: ${kb(size)} gzip is over the route chunk budget of ${kb(limit)}`,
      );
    }
  }
}
if (css > CSS_BUDGET) {
  problems.push(`css ${kb(css)} gzip is over the budget of ${kb(CSS_BUDGET)}`);
}
console.log(
  `check:bundle css ${kb(css)} (budget ${CSS_BUDGET}), ${lazy} lazy chunks checked`,
);

console.log(
  `check:bundle first load total ${total} B = ${kb(total)} (budget ${BUDGET.total}), entry ${entry} B = ${kb(entry)} (budget ${BUDGET.entry})`,
);
console.log(
  `             measured + ${HEADROOM * 100}% would be { total: ${suggestBudget(total)}, entry: ${suggestBudget(entry)} }`,
);
if (total > BUDGET.total) {
  problems.push(
    `first load ${kb(total)} gzip is over the budget of ${kb(BUDGET.total)}`,
  );
}
if (entry === 0) {
  problems.push(
    'the entry chunk (index-*.js) was not found, the check cannot run',
  );
} else if (entry > BUDGET.entry) {
  problems.push(
    `entry ${kb(entry)} gzip is over the budget of ${kb(BUDGET.entry)}`,
  );
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) {
    console.error(`error ${problem}`);
  }
  console.error(
    `\ncheck:bundle failed with ${new Set(problems).size} problem(s)`,
  );
  process.exit(1);
}
console.log('check:bundle ok: the first load is within budget');
