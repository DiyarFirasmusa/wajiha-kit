#!/usr/bin/env node
// kit-contract: keeps the frontend honest against the backend's OpenAPI file. No dependency, offline, read-only
// except for the snapshot with --save.
//   node kit-contract.mjs [project-dir] [--spec <file>] [--json] [--save]
// Reports (1) endpoints the code calls that the spec does not have (invented endpoints), (2) a path called with a method
// the spec does not offer, (3) operations added, removed or changed since the last --save, with the files that call them,
// (4) operations nothing calls yet. Exit code 1 for (1) or (2), so a hook or a gate can use it.
// A project that keeps its paths in one map (export const endpoints = { users: { list: '/users' } }) is read too: the key a
// call names (api.post(endpoints.users.list, body)) is resolved to its path, so the method of that call is checked.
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
const files = [];
const toPath = (literal) => {
  const path = normalise(literal);
  return basePath && path.startsWith(`${basePath}/`) ? `/${path.slice(basePath.length + 1)}` : path;
};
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
    const text = readFileSync(full, 'utf8');
    files.push({ rel, text });
    text
      .split('\n')
      .forEach((line, index) => {
        if (/^\s*(import|export .* from|\/\/|\*)/.test(line) || ROUTE_LIKE.test(line)) return;
        const method = (line.match(/\.(get|post|put|patch|delete)\s*[<(]/i) ?? line.match(/method:\s*['"`](GET|POST|PUT|PATCH|DELETE)['"`]/i))?.[1]?.toLowerCase();
        for (const m of line.matchAll(/(['"`])((?:\$\{[^}]*\})?\/[A-Za-z0-9_\-./{}$:]*(?:\$\{[^}]*\}[A-Za-z0-9_\-./{}$:]*)*)(?:\?[^'"`]*)?\1/g)) {
          const literal = m[2];
          if (literal.length < 2 || /\.(png|svg|jpg|jpeg|webp|gif|css|js|json|ico|woff2?|pdf)$/i.test(literal)) continue;
          const path = toPath(literal);
          // Nothing but parameters, or only the shared start of every path (const BASE = '/api/v1'): not an endpoint.
          if (!/[a-z0-9]/.test(path.replace(/\{\}/g, '')) || path === basePath || path === prefix || prefix.startsWith(`${path}/`)) continue;
          if (!(CALL_LIKE.test(line) || apiFile || (prefix && path.startsWith(`${prefix}/`)))) continue;
          calls.push({ file: rel, line: index + 1, path, literal, method, matches: specPathsFor(path) });
        }
      });
  }
};
for (const dir of srcDirs) walk(join(root, dir));

// Endpoint maps. An object whose values are paths (or functions that return one), nested or flat, is a map; a call that
// passes one of its keys as the first argument of an HTTP method is a call to that path with that method.
const PATH_LITERAL = /(['"`])((?:\$\{[^}]*\})?\/?[A-Za-z0-9_\-./{}$:]*(?:\$\{[^}]*\}[A-Za-z0-9_\-./{}$:]*)*)\1/;
const skipBlank = (text, from) => {
  let i = from;
  for (;;) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (text.startsWith('//', i)) i = text.indexOf('\n', i) === -1 ? text.length : text.indexOf('\n', i);
    else if (text.startsWith('/*', i)) i = text.indexOf('*/', i) === -1 ? text.length : text.indexOf('*/', i) + 2;
    else return i;
  }
};
// The index after a value: the next comma or closing brace that is not inside brackets, a string or a template.
const valueEnd = (text, from) => {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      for (i += 1; i < text.length && text[i] !== ch; i += 1) if (text[i] === '\\') i += 1;
    } else if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (ch === '}') {
      if (depth === 0) return i;
      depth -= 1;
    } else if (ch === ',' && depth === 0) return i;
  }
  return text.length;
};
const readMap = (text, open) => {
  const leaves = new Map();
  let other = 0;
  const object = (from, trail) => {
    let i = skipBlank(text, from + 1);
    while (i < text.length && text[i] !== '}') {
      const key = /^(?:([A-Za-z_$][\w$]*)|'([^']*)'|"([^"]*)")\s*:/.exec(text.slice(i, i + 200));
      if (!key) return -1;
      const name = key[1] ?? key[2] ?? key[3];
      i = skipBlank(text, i + key[0].length);
      if (text[i] === '{') {
        i = object(i, [...trail, name]);
        if (i === -1) return -1;
      } else {
        const end = valueEnd(text, i);
        const literal = PATH_LITERAL.exec(text.slice(i, end))?.[2];
        if (literal?.includes('/')) leaves.set([...trail, name].join('.'), literal);
        else other += 1;
        i = end;
      }
      i = skipBlank(text, i);
      if (text[i] === ',') i = skipBlank(text, i + 1);
    }
    return i < text.length ? i + 1 : -1;
  };
  return object(open, []) !== -1 && leaves.size >= 2 && leaves.size > other ? leaves : undefined;
};
const maps = [];
for (const { rel, text } of files) {
  for (const m of text.matchAll(/(?:^|\n)[ \t]*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*\{/g)) {
    const leaves = readMap(text, m.index + m[0].length - 1);
    if (leaves) maps.push({ name: m[1], file: rel, leaves });
  }
}
const mapNames = new Set(maps.map((m) => m.name));
// The map a name means in a file: the one the file defines, else the one its import names (by the end of the import path).
const mapsOf = (rel, name, specifier) => {
  const named = maps.filter((m) => m.name === name);
  const own = named.filter((m) => m.file === rel);
  if (own.length) return own;
  const tail = specifier?.replace(/^(?:\.{1,2}\/)+|^[@~]\/|^#\/?/, '').replace(/\.[jt]sx?$/, '');
  const byPath = tail ? named.filter((m) => m.file.replace(/\.[jt]sx?$/, '').replace(/\/index$/, '').endsWith(tail.replace(/\/index$/, ''))) : [];
  return byPath.length ? byPath : named;
};
const mapCalls = [];
const usedMaps = new Set();
const NOT_A_CLIENT = /(^|\.)(map|set|cache|params|searchParams|headers|formData|storage|localStorage|sessionStorage)$/i;
for (const { rel, text } of mapNames.size ? files : []) {
  const locals = new Map(maps.filter((m) => m.file === rel).map((m) => [m.name, { name: m.name }]));
  for (const imp of text.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    for (const part of imp[1].split(',')) {
      const [name, alias] = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/);
      if (mapNames.has(name)) locals.set(alias ?? name, { name, specifier: imp[2] });
    }
  }
  for (const [local, { name, specifier }] of locals) {
    const candidates = mapsOf(rel, name, specifier);
    for (const ref of text.matchAll(new RegExp(`(?<![\\w$.])${local.replace(/\$/g, '\\$')}((?:\\s*\\.\\s*[A-Za-z_$][\\w$]*)+)`, 'g'))) {
      const key = ref[1].replace(/\s+/g, '').slice(1);
      const literals = [...new Set(candidates.map((m) => m.leaves.get(key)).filter(Boolean))];
      if (literals.length !== 1 || new Set(literals.map(toPath)).size !== 1) continue;
      const lineStart = text.lastIndexOf('\n', ref.index) + 1;
      const lineEnd = text.indexOf('\n', ref.index) === -1 ? text.length : text.indexOf('\n', ref.index);
      if (/^\s*(\/\/|\*)/.test(text.slice(lineStart, lineEnd))) continue;
      const opened = /([\w$.]+)\s*\.\s*(get|post|put|patch|delete)\s*(?:<[^()]*>)?\s*\(\s*$/.exec(text.slice(Math.max(0, ref.index - 300), ref.index));
      const after = text.slice(lineStart, Math.min(ref.index + 240, text.length)).split(';')[0];
      const method = (opened && !NOT_A_CLIENT.test(opened[1]) ? opened[2] : after.match(/method:\s*['"`](GET|POST|PUT|PATCH|DELETE)['"`]/i)?.[1])?.toLowerCase();
      if (!method) continue;
      const path = toPath(literals[0]);
      for (const m of candidates) if (m.leaves.get(key) === literals[0]) usedMaps.add(m);
      mapCalls.push({ file: rel, line: text.slice(0, ref.index).split('\n').length, path, literal: literals[0], key: `${local}.${key}`, method, matches: specPathsFor(path) });
    }
  }
}

const invented = calls.filter((c) => c.matches.length === 0);
const methodsOf = (c) => [...operations.values()].filter((o) => c.matches.includes(o.path)).map((o) => o.method);
const wrongMethod = [...calls, ...mapCalls].filter((c) => c.method && c.matches.length > 0 && !methodsOf(c).includes(c.method));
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
  return [...new Set([...calls, ...mapCalls].filter((c) => (c.matches.length ? c.matches.includes(path) : c.path === path || path.endsWith(c.path))).map((c) => `${c.file}:${c.line}`))];
};
const impact = [...changes.changed, ...changes.removed].map((key) => ({ operation: labelOf(key), removed: changes.removed.includes(key), calledFrom: callersOf(key) }));

const report = {
  spec: relative(root, specPath).split(sep).join('/'),
  operations: operations.size,
  sharedPrefix: prefix || null,
  callsFound: calls.length,
  endpointMaps: [...usedMaps].map((m) => ({ name: m.name, file: m.file, paths: m.leaves.size })),
  callsThroughMaps: mapCalls.length,
  inventedEndpoints: invented.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal })),
  wrongMethod: wrongMethod.map((c) => ({ where: `${c.file}:${c.line}`, endpoint: c.literal, ...(c.key ? { key: c.key } : {}), used: c.method.toUpperCase(), offered: [...new Set(methodsOf(c).map((m) => m.toUpperCase()))] })),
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
  const out = [`Contract: ${report.spec}, ${report.operations} operations${prefix ? ` (every path starts with ${prefix})` : ''}, ${report.callsFound} calls found in ${srcDirs.join(', ') || 'no source folder'}${mapCalls.length ? `, ${mapCalls.length} calls through ${[...new Set([...usedMaps].map((m) => m.name))].join(', ')}` : ''}`];
  out.push(invented.length ? `\nNOT IN THE SPEC (${invented.length}): the backend has no such endpoint; do not invent it, ask for it\n${report.inventedEndpoints.map((e) => `  ${e.where}  ${e.endpoint}`).join('\n')}` : '\nEvery endpoint the code calls is in the spec.');
  if (wrongMethod.length) out.push(`\nWRONG METHOD (${wrongMethod.length})\n${report.wrongMethod.map((e) => `  ${e.where}  ${e.endpoint}${e.key ? ` (${e.key})` : ''}: code uses ${e.used}, spec offers ${e.offered.join('/')}`).join('\n')}`);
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
