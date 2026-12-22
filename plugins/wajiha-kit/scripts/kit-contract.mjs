#!/usr/bin/env node
// kit-contract: keeps the frontend honest against the backend's OpenAPI file. No dependency, offline, read-only
// except for the snapshot with --save.
//   node kit-contract.mjs [project-dir] [--spec <file>] [--json] [--save]
// Reports (1) endpoints the code calls that the spec does not have (invented endpoints), (2) a path called with a method
// the spec does not offer, (3) operations added, removed or changed since the last --save, with the files that call them,
// (4) operations nothing calls yet. Exit code 1 for (1) or (2), so a hook or a gate can use it.
// The spec: --spec, else contract.spec in .claude/wajiha-kit.json, else docs/api/openapi.json (or swagger.json). JSON only.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, dirname, extname, sep } from 'node:path';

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
const specPath = [specFlag, config.contract?.spec, 'docs/api/openapi.json', 'docs/api/swagger.json', 'openapi.json']
  .filter(Boolean)
  .map((p) => join(root, p))
  .find((p) => existsSync(p));
if (!specPath) {
  console.error('No OpenAPI file found (docs/api/openapi.json, or contract.spec in .claude/wajiha-kit.json, or --spec). JSON only: convert YAML first.');
  process.exit(66);
}
const spec = readJson(specPath);
if (!spec?.paths) {
  console.error(`${relative(root, specPath)} is not an OpenAPI document with "paths".`);
  process.exit(66);
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const resolve = (node, depth = 0) => {
  if (depth > 6 || node === null || typeof node !== 'object') return node;
  if (typeof node.$ref === 'string') {
    const target = node.$ref.replace(/^#\//, '').split('/').reduce((acc, key) => acc?.[key.replace(/~1/g, '/').replace(/~0/g, '~')], spec);
    return resolve(target, depth + 1);
  }
  if (Array.isArray(node)) return node.map((n) => resolve(n, depth + 1));
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolve(v, depth + 1)]));
};
const normalise = (path) =>
  '/' + path.replace(/\{[^}]*\}|\$\{[^}]*\}|:[A-Za-z_][A-Za-z0-9_]*|<[^>]*>/g, '{}').split('?')[0].replace(/^\/+|\/+$/g, '');
const basePath = (() => {
  const url = spec.servers?.[0]?.url ?? spec.basePath ?? '';
  try {
    return new URL(url, 'http://x').pathname.replace(/\/$/, '');
  } catch {
    return '';
  }
})();

const operations = new Map();
for (const [rawPath, item] of Object.entries(spec.paths)) {
  for (const method of METHODS) {
    const op = item[method];
    if (!op) continue;
    const key = `${method.toUpperCase()} ${normalise(rawPath)}`;
    const shape = resolve({ parameters: [...(item.parameters ?? []), ...(op.parameters ?? [])], requestBody: op.requestBody, responses: Object.fromEntries(Object.entries(op.responses ?? {}).filter(([c]) => /^2/.test(c))) });
    operations.set(key, { key, path: normalise(rawPath), rawPath, method, operationId: op.operationId, hash: createHash('sha1').update(JSON.stringify(shape)).digest('hex').slice(0, 12) });
  }
}
const pathsInSpec = new Set([...operations.values()].map((o) => o.path));

const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.output', 'coverage', 'public', 'mocks', 'e2e', 'test', 'tests', '__tests__']);
const SOURCE = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte']);
const srcDirs = (config.srcDirs?.length ? config.srcDirs : [config.srcDir ?? 'src']).filter((d) => existsSync(join(root, d)));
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
    const lines = readFileSync(full, 'utf8').split('\n');
    const callLike = /(axios|fetch\(|\$fetch|privateApi|publicApi|apiClient|\bapi\b|http\.|client\.|ky\.|request\()/i;
    lines.forEach((line, index) => {
      if (/^\s*(import|export .* from)\b/.test(line)) return;
      const method = (line.match(/\.(get|post|put|patch|delete)\s*[<(]/i) ?? line.match(/method:\s*['"`](GET|POST|PUT|PATCH|DELETE)['"`]/i))?.[1]?.toLowerCase();
      for (const m of line.matchAll(/(['"`])(\/[A-Za-z0-9_\-./{}$:]*(?:\$\{[^}]*\}[A-Za-z0-9_\-./{}$:]*)*)(?:\?[^'"`]*)?\1/g)) {
        const literal = m[2];
        if (literal.length < 2 || /\.(png|svg|jpg|jpeg|webp|css|js|json|ico|woff2?)$/i.test(literal)) continue;
        const looksApi = callLike.test(line) || /(service|api|client|http)/i.test(rel) || (basePath && literal.startsWith(basePath));
        if (!looksApi) continue;
        let path = normalise(literal);
        if (basePath && path.startsWith(basePath + '/')) path = '/' + path.slice(basePath.length + 1);
        else if (basePath && path === basePath) continue;
        calls.push({ file: rel, line: index + 1, path, literal, method });
      }
    });
  }
};
for (const dir of srcDirs) walk(join(root, dir));

const known = (path) => pathsInSpec.has(path) || [...pathsInSpec].some((p) => p.endsWith(path) && path.split('/').length > 2);
const invented = calls.filter((c) => !known(c.path));
const wrongMethod = calls.filter((c) => c.method && known(c.path) && ![...operations.values()].some((o) => (o.path === c.path || (o.path.endsWith(c.path) && c.path.split('/').length > 2)) && o.method === c.method));
const usedPaths = new Set(calls.map((c) => c.path));
const unused = [...operations.values()].filter((o) => ![...usedPaths].some((p) => p === o.path || o.path.endsWith(p)));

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
const callersOf = (key) => {
  const op = operations.get(key) ?? { path: key.split(' ')[1] };
  return [...new Set(calls.filter((c) => c.path === op.path || op.path.endsWith(c.path)).map((c) => `${c.file}:${c.line}`))];
};
const impact = [...changes.changed, ...changes.removed].map((key) => ({ operation: key, calledFrom: callersOf(key) }));

const report = {
  spec: relative(root, specPath),
  operations: operations.size,
  callsFound: calls.length,
  inventedEndpoints: invented.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal })),
  wrongMethod: wrongMethod.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal, used: c.method.toUpperCase(), offered: [...operations.values()].filter((o) => o.path === c.path).map((o) => o.method.toUpperCase()) })),
  sinceLastSnapshot: snapshot ? { ...changes, impact } : 'no snapshot yet (run with --save once the contract is the one the code was written against)',
  notCalledYet: unused.map((o) => o.key),
};

if (flags.has('--save')) {
  mkdirSync(dirname(snapshotPath), { recursive: true });
  writeFileSync(snapshotPath, JSON.stringify({ spec: report.spec, savedAt: new Date().toISOString(), operations: Object.fromEntries([...operations].map(([k, o]) => [k, o.hash])) }, null, 2));
}
if (flags.has('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const out = [`Contract: ${report.spec}, ${report.operations} operations, ${report.callsFound} calls found in ${srcDirs.join(', ') || 'no source folder'}`];
  out.push(invented.length ? `\nNOT IN THE SPEC (${invented.length}): the backend has no such endpoint; do not invent it, ask for it\n${report.inventedEndpoints.map((e) => `  ${e.where}  ${e.endpoint}`).join('\n')}` : '\nEvery endpoint the code calls is in the spec.');
  if (wrongMethod.length) out.push(`\nWRONG METHOD (${wrongMethod.length})\n${report.wrongMethod.map((e) => `  ${e.where}  ${e.endpoint}: code uses ${e.used}, spec offers ${e.offered.join('/')}`).join('\n')}`);
  if (snapshot) {
    out.push(`\nSince the snapshot (${snapshot.savedAt}): ${changes.added.length} added, ${changes.changed.length} changed, ${changes.removed.length} removed`);
    for (const k of changes.added) out.push(`  + ${k}`);
    for (const i of impact) out.push(`  ~ ${i.operation}${changes.removed.includes(i.operation) ? ' (removed)' : ''}  called from: ${i.calledFrom.join(', ') || 'nowhere yet'}`);
  } else out.push(`\n${report.sinceLastSnapshot}`);
  if (unused.length) out.push(`\nIn the spec, not called yet: ${unused.length}${unused.length <= 12 ? '\n' + unused.map((o) => '  ' + o.key).join('\n') : ''}`);
  if (flags.has('--save')) out.push('\nSnapshot saved to .claude/state/contract-snapshot.json');
  console.log(out.join('\n'));
}
process.exit(invented.length || wrongMethod.length ? 1 : 0);
