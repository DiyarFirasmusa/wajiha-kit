#!/usr/bin/env node
// kit-contract: keeps the frontend honest against the backend's OpenAPI file. No dependency, offline, read-only
// except for the snapshot with --save.
//   node kit-contract.mjs [project-dir] [--spec <file>] [--json] [--save]
// Reports (1) endpoints the code calls that the spec does not have (invented endpoints), (2) a path called with a method
// the spec does not offer, (3) operations added, removed or changed since the last --save, with the files that call them,
// (4) operations nothing calls yet. Exit code 1 for (1) or (2), so a hook or a gate can use it.
// The spec: --spec, else contract.spec in .claude/wajiha-kit.json, else docs/api/openapi.json (or swagger.json). JSON only.
// Matching is forgiving where backends and clients usually differ: letter case (/api/Users and /api/users), and a prefix
// every path of the spec shares (/api/v1) that the client keeps in its base URL.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, dirname, extname, sep, resolve as resolvePath } from 'node:path';

const argv = process.argv.slice(2);
const takeValue = (name) => {
  const i = argv.indexOf(name);
  if (i === -1) return undefined;
  const value = argv[i + 1];
  argv.splice(i, 2);
  return value;
};
const specFlag = takeValue('--spec');
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const root = argv.find((a) => !a.startsWith('--')) ?? process.cwd();
const readJson = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
};
const config = readJson(join(root, '.claude', 'wajiha-kit.json')) ?? {};
const named = specFlag ?? config.contract?.spec;
if (named && !existsSync(resolvePath(root, named))) {
  console.error(`The OpenAPI file ${named} does not exist.`);
  process.exit(66);
}
const specPath = [named, 'docs/api/openapi.json', 'docs/api/swagger.json', 'openapi.json', 'swagger.json']
  .filter(Boolean)
  .map((p) => resolvePath(root, p))
  .find((p) => existsSync(p));
if (!specPath) {
  console.error('No OpenAPI file found (docs/api/openapi.json, or contract.spec in .claude/wajiha-kit.json, or --spec). JSON only: convert YAML first.');
  process.exit(66);
}
const spec = readJson(specPath);
if (!spec?.paths) {
  console.error(`${relative(root, specPath)} is not an OpenAPI JSON document with "paths".`);
  process.exit(66);
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
// Follows every $ref, so a field added three schemas deep still changes the operation's hash. A schema that points
// back at itself is cut at the second visit.
const deref = (node, trail = []) => {
  if (node === null || typeof node !== 'object') return node;
  if (typeof node.$ref === 'string') {
    if (trail.includes(node.$ref) || trail.length > 40) return { $ref: node.$ref };
    const target = node.$ref.replace(/^#\//, '').split('/').reduce((acc, key) => acc?.[key.replace(/~1/g, '/').replace(/~0/g, '~')], spec);
    return deref(target, [...trail, node.$ref]);
  }
  if (Array.isArray(node)) return node.map((n) => deref(n, trail));
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, deref(v, trail)]));
};
const normalise = (path) =>
  '/' +
  path
    .replace(/^\$\{[^}]*\}/, '')
    .replace(/\{[^}]*\}|\$\{[^}]*\}|:[A-Za-z_][A-Za-z0-9_]*|<[^>]*>/g, '{}')
    .split('?')[0]
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
const basePath = (() => {
  const url = spec.servers?.[0]?.url ?? spec.basePath ?? '';
  try {
    return new URL(url, 'http://x').pathname.replace(/\/$/, '').toLowerCase();
  } catch {
    return '';
  }
})();

const operations = new Map();
for (const [rawPath, item] of Object.entries(spec.paths)) {
  for (const method of METHODS) {
    const op = item?.[method];
    if (!op) continue;
    const key = `${method.toUpperCase()} ${normalise(rawPath)}`;
    const shape = deref({ parameters: [...(item.parameters ?? []), ...(op.parameters ?? [])], requestBody: op.requestBody, responses: Object.fromEntries(Object.entries(op.responses ?? {}).filter(([c]) => /^2/.test(c))) });
    operations.set(key, { key, label: `${method.toUpperCase()} ${rawPath}`, path: normalise(rawPath), method, operationId: op.operationId, hash: createHash('sha1').update(JSON.stringify(shape)).digest('hex').slice(0, 12) });
  }
}
const specPaths = [...new Set([...operations.values()].map((o) => o.path))];
const pathsInSpec = new Set(specPaths);
// The part every path of the spec starts with (/api/v1): clients usually keep it in their base URL and call '/users'.
const prefix = (() => {
  const split = specPaths.map((p) => p.split('/').filter(Boolean));
  if (split.length < 2) return '';
  const out = [];
  for (let i = 0; ; i += 1) {
    const segment = split[0][i];
    if (!segment || segment === '{}' || split.some((s) => s[i] !== segment || s.length <= i + 1)) break;
    out.push(segment);
  }
  return out.length ? `/${out.join('/')}` : '';
})();
const specSegments = specPaths.map((p) => [p, p.split('/')]);
const specPathsFor = (path) => {
  const candidates = [path, prefix && !path.startsWith(`${prefix}/`) ? prefix + path : ''].filter(Boolean);
  const direct = candidates.filter((p) => pathsInSpec.has(p));
  if (direct.length) return direct;
  // A variable in the code where the spec has fixed words (`/series/${id}/${step}` for .../next, .../stop): every one it can be.
  const wild = candidates.flatMap((candidate) => {
    const segments = candidate.split('/');
    if (!segments.includes('{}')) return [];
    return specSegments.filter(([, s]) => s.length === segments.length && segments.every((segment, i) => segment === '{}' || segment === s[i])).map(([p]) => p);
  });
  if (wild.length) return wild;
  return path.split('/').length > 2 ? specPaths.filter((p) => p.endsWith(path)) : [];
};

const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.output', 'coverage', 'public', 'mocks', 'e2e', 'test', 'tests', '__tests__']);
const SOURCE = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte']);
const srcDirs = (config.srcDirs?.length ? config.srcDirs : [config.srcDir ?? 'src']).filter((d) => existsSync(join(root, d)));
// A line that calls the backend, a file of the API layer, and a line that is about pages of the app (never an API call).
const CALL_LIKE = /(axios|fetch\(|\$fetch|privateApi|publicApi|apiClient|\bapi\b|\bhttp\.|\bclient\.|\bky\.|request\()/i;
const API_FILE = /(^|\/)(api|apis|services?|http|endpoints?|requests?)(\/|[.-])|[.-](service|api|client|endpoints?)\.[jt]sx?$/i;
const ROUTE_LIKE = /(navigate\(|redirect\(|router\.(push|replace|navigate)|createFileRoute|createLazyFileRoute|createRoute\(|\bto[=:]|\bhref[=:]|\bpath:|pathname|<Link\b|<NavLink\b|<a\s)/;
const calls = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!SOURCE.has(extname(entry.name)) || /\.(test|spec|stories)\./.test(entry.name) || statSync(full).size > 200_000) continue;
    const rel = relative(root, full).split(sep).join('/');
    const apiFile = API_FILE.test(rel);
    readFileSync(full, 'utf8')
      .split('\n')
      .forEach((line, index) => {
        if (/^\s*(import|export .* from|\/\/|\*)/.test(line) || ROUTE_LIKE.test(line)) return;
        const method = (line.match(/\.(get|post|put|patch|delete)\s*[<(]/i) ?? line.match(/method:\s*['"`](GET|POST|PUT|PATCH|DELETE)['"`]/i))?.[1]?.toLowerCase();
        for (const m of line.matchAll(/(['"`])((?:\$\{[^}]*\})?\/[A-Za-z0-9_\-./{}$:]*(?:\$\{[^}]*\}[A-Za-z0-9_\-./{}$:]*)*)(?:\?[^'"`]*)?\1/g)) {
          const literal = m[2];
          if (literal.length < 2 || /\.(png|svg|jpg|jpeg|webp|gif|css|js|json|ico|woff2?|pdf)$/i.test(literal)) continue;
          let path = normalise(literal);
          if (basePath && path.startsWith(`${basePath}/`)) path = `/${path.slice(basePath.length + 1)}`;
          // Nothing but parameters, or only the shared start of every path (const BASE = '/api/v1'): not an endpoint.
          if (!/[a-z0-9]/.test(path.replace(/\{\}/g, '')) || path === basePath || path === prefix || prefix.startsWith(`${path}/`)) continue;
          if (!(CALL_LIKE.test(line) || apiFile || (prefix && path.startsWith(`${prefix}/`)))) continue;
          calls.push({ file: rel, line: index + 1, path, literal, method, matches: specPathsFor(path) });
        }
      });
  }
};
for (const dir of srcDirs) walk(join(root, dir));

const invented = calls.filter((c) => c.matches.length === 0);
const methodsOf = (c) => [...operations.values()].filter((o) => c.matches.includes(o.path)).map((o) => o.method);
const wrongMethod = calls.filter((c) => c.method && c.matches.length > 0 && !methodsOf(c).includes(c.method));
const calledPaths = new Set(calls.flatMap((c) => c.matches));
const unused = [...operations.values()].filter((o) => !calledPaths.has(o.path));

const snapshotPath = join(root, '.claude', 'state', 'contract-snapshot.json');
const snapshot = readJson(snapshotPath);
const changes = { added: [], removed: [], changed: [] };
if (snapshot?.operations) {
  for (const [key, op] of operations) {
    if (!(key in snapshot.operations)) changes.added.push(key);
    else if (snapshot.operations[key] !== op.hash) changes.changed.push(key);
  }
  for (const key of Object.keys(snapshot.operations)) if (!operations.has(key)) changes.removed.push(key);
}
const labelOf = (key) => operations.get(key)?.label ?? key;
const callersOf = (key) => {
  const path = operations.get(key)?.path ?? key.split(' ')[1];
  return [...new Set(calls.filter((c) => (c.matches.length ? c.matches.includes(path) : c.path === path || path.endsWith(c.path))).map((c) => `${c.file}:${c.line}`))];
};
const impact = [...changes.changed, ...changes.removed].map((key) => ({ operation: labelOf(key), removed: changes.removed.includes(key), calledFrom: callersOf(key) }));

const report = {
  spec: relative(root, specPath).split(sep).join('/'),
  operations: operations.size,
  sharedPrefix: prefix || null,
  callsFound: calls.length,
  inventedEndpoints: invented.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal })),
  wrongMethod: wrongMethod.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal, used: c.method.toUpperCase(), offered: [...new Set(methodsOf(c).map((m) => m.toUpperCase()))] })),
  sinceLastSnapshot: snapshot ? { added: changes.added.map(labelOf), changed: changes.changed.map(labelOf), removed: changes.removed.map(labelOf), impact } : 'no snapshot yet (run with --save once the contract is the one the code was written against)',
  notCalledYet: unused.map((o) => o.label),
};

if (flags.has('--save')) {
  mkdirSync(dirname(snapshotPath), { recursive: true });
  writeFileSync(snapshotPath, JSON.stringify({ spec: report.spec, savedAt: new Date().toISOString(), operations: Object.fromEntries([...operations].map(([k, o]) => [k, o.hash])) }, null, 2));
}
if (flags.has('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const out = [`Contract: ${report.spec}, ${report.operations} operations${prefix ? ` (every path starts with ${prefix})` : ''}, ${report.callsFound} calls found in ${srcDirs.join(', ') || 'no source folder'}`];
  out.push(invented.length ? `\nNOT IN THE SPEC (${invented.length}): the backend has no such endpoint; do not invent it, ask for it\n${report.inventedEndpoints.map((e) => `  ${e.where}  ${e.endpoint}`).join('\n')}` : '\nEvery endpoint the code calls is in the spec.');
  if (wrongMethod.length) out.push(`\nWRONG METHOD (${wrongMethod.length})\n${report.wrongMethod.map((e) => `  ${e.where}  ${e.endpoint}: code uses ${e.used}, spec offers ${e.offered.join('/')}`).join('\n')}`);
  if (snapshot) {
    out.push(`\nSince the snapshot (${snapshot.savedAt}): ${changes.added.length} added, ${changes.changed.length} changed, ${changes.removed.length} removed`);
    for (const k of changes.added) out.push(`  + ${labelOf(k)}`);
    for (const i of impact) out.push(`  ~ ${i.operation}${i.removed ? ' (removed)' : ''}  called from: ${i.calledFrom.join(', ') || 'nowhere yet'}`);
  } else out.push(`\n${report.sinceLastSnapshot}`);
  if (unused.length) out.push(`\nIn the spec, not called yet: ${unused.length}${unused.length <= 12 ? '\n' + unused.map((o) => '  ' + o.label).join('\n') : ''}`);
  if (flags.has('--save')) out.push('\nSnapshot saved to .claude/state/contract-snapshot.json');
  console.log(out.join('\n'));
}
process.exit(invented.length || wrongMethod.length ? 1 : 0);
