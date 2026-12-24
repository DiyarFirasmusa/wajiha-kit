#!/usr/bin/env node
// kit-patterns: reads how THIS project already writes each kind of file and writes the answer to .claude/patterns.md, so a skill
// copies a real example of the project instead of guessing. No dependency, offline, read-only except for that one file.
//   node kit-patterns.mjs [project-dir] [--check] [--stdout]
//   --check   print "fresh" or "stale" (exit 0 or 1) and write nothing
//   --stdout  print the markdown instead of writing the file
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, basename, dirname, extname, sep, posix } from 'node:path';

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const root = argv.find((a) => !a.startsWith('--')) ?? process.cwd();
const config = (() => {
  try {
    return JSON.parse(readFileSync(join(root, '.claude', 'wajiha-kit.json'), 'utf8'));
  } catch {
    return {};
  }
})();
const srcDirs = (config.srcDirs?.length ? config.srcDirs : [config.srcDir ?? 'src']).filter((d) => existsSync(join(root, d)));
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.output', 'coverage', '.turbo', '.vite', 'public']);
const SOURCE = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue', '.svelte']);
const generated = (config.generatedPaths ?? []).map((g) => g.replace(/\*\*?/g, '').replace(/\/$/, '')).filter(Boolean);

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (SOURCE.has(extname(entry.name)) && !/\.(d)\.ts$/.test(entry.name)) {
      const rel = relative(root, full).split(sep).join('/');
      if (generated.some((g) => rel.includes(g))) continue;
      const stat = statSync(full);
      if (stat.size > 200_000) continue;
      files.push({ rel, name: entry.name, text: readFileSync(full, 'utf8') });
    }
  }
};
for (const dir of srcDirs) walk(join(root, dir));

// From the content, not from file dates: a fresh clone or a pull on another machine gives the same answer.
files.sort((a, b) => (a.rel < b.rel ? -1 : 1));
const digest = createHash('sha1');
for (const f of files) digest.update(`${f.rel}\0${f.text}\0`);
const fingerprint = `${files.length}:${digest.digest('hex').slice(0, 12)}`;
const outPath = join(root, '.claude', 'patterns.md');
const previous = existsSync(outPath) ? readFileSync(outPath, 'utf8') : '';
if (flags.has('--check')) {
  const fresh = previous.includes(`fingerprint: ${fingerprint}`);
  console.log(fresh ? 'fresh' : 'stale');
  process.exit(fresh ? 0 : 1);
}

const isTest = (f) => /\.(test|spec|stories)\.[jt]sx?$/.test(f.name) || /(^|\/)(__tests__|e2e|tests?|mocks?)\//.test(f.rel);
const code = files.filter((f) => !isTest(f));
const lines = (f) => f.text.split('\n').length;

const KINDS = [
  ['page / route', (f) => /(^|\/)(routes?|pages?|app)\//.test(f.rel) && /(createFileRoute|createRoute|export default|createLazyFileRoute|<Route\b)/.test(f.text) && !/\/components\//.test(f.rel)],
  ['table', (f) => /(useReactTable|@tanstack\/react-table|<Table\b|<DataTable\b|getColumns)/.test(f.text) && /\.(tsx|vue)$/.test(f.name)],
  ['form', (f) => /(useForm\b|react-hook-form|formik|createForm|@tanstack\/react-form|vee-validate)/.test(f.text) && (/\.(tsx|vue|svelte)$/.test(f.name) || /form/i.test(f.name))],
  ['dialog / modal', (f) => /(Dialog|Modal|Drawer|Sheet)/.test(f.name) || /<(Dialog|Modal|Drawer|Sheet)\b/.test(f.text)],
  ['data hook (queries, mutations)', (f) => /(useQuery|useMutation|useInfiniteQuery|useSWR|useSuspenseQuery|createApi)/.test(f.text) && /(^|\/)use[-A-Z]|hooks?\//.test(f.rel)],
  ['API / service call', (f) => /(axios|fetch\(|privateApi|publicApi|ky\.|\$fetch|apiClient)/.test(f.text) && /(service|api|client|http)/i.test(f.rel) && !/\.(tsx|vue)$/.test(f.name)],
  ['store / state', (f) => /(zustand|createSlice|defineStore|createStore|atom\(|createContext)/.test(f.text) && !/\.(tsx)$/.test(f.name) || /store/i.test(f.name) && /(create\(|createSlice|defineStore)/.test(f.text)],
  ['validation schema', (f) => /(z\.object|yup\.object|valibot|v\.object|Joi\.)/.test(f.text)],
  ['guard / permission', (f) => /(guard|permission|requireAuth|can\()/i.test(f.rel + f.text.slice(0, 600)) && /(guard|permission)/i.test(f.rel)],
  ['layout', (f) => (/(^|\/)layouts?\//.test(f.rel) || /^layout/i.test(f.name)) && /\.(tsx|vue)$/.test(f.name)],
  ['hook (other)', (f) => /(^|\/)use[-A-Z]/.test(f.rel) || /export (default )?function use[A-Z]/.test(f.text)],
  ['component', (f) => /\.(tsx|vue|svelte)$/.test(f.name) && /(components?|ui)\//.test(f.rel)],
];

const stem = (rel) => rel.replace(/\.[jt]sx?$|\.vue$|\.svelte$/, '').replace(/\/index$/, '');
// Who imports a file: each import is resolved to the file it names (a relative path from the importing file, an alias
// from a source folder), so `./cups` in one feature does not count for every other folder named cups.
const stems = new Set(code.map((f) => stem(f.rel)));
const importCount = new Map();
for (const f of code) {
  const counted = new Set();
  for (const m of f.text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    const targets = spec.startsWith('.') ? [posix.join(posix.dirname(f.rel), spec)] : /^[@~#]\//.test(spec) ? srcDirs.map((dir) => posix.join(dir, spec.slice(2))) : [];
    for (const target of targets) {
      const key = stem(target);
      if (!stems.has(key) || counted.has(key) || key === stem(f.rel)) continue;
      counted.add(key);
      importCount.set(key, (importCount.get(key) ?? 0) + 1);
    }
  }
}
const importers = (f) => importCount.get(stem(f.rel)) ?? 0;

const owner = new Map();
for (const f of code) owner.set(f.rel, KINDS.find(([, m]) => m(f))?.[0]);
const pick = (label) => {
  const found = code.filter((f) => owner.get(f.rel) === label);
  // The usual size of this kind of file: with nothing else to tell two files apart (routes are imported by nobody),
  // the one closest to it is the typical one.
  const sizes = found.map(lines).sort((a, b) => a - b);
  const median = sizes[Math.floor(sizes.length / 2)] ?? 0;
  const scored = found.map((f) => {
    const n = lines(f);
    const typical = -Math.min(3, (Math.abs(n - median) / Math.max(median, 1)) * 3);
    const sizeFit = n < 15 ? -4 : n > 320 ? -3 : n > 200 ? -1 : 0;
    const feature = /(^|\/)(features|modules|pages|screens|domains)\//.test(f.rel) ? 2 : 0;
    const primitive = /(^|\/)(ui|primitives|vendor)\//.test(f.rel) ? -3 : 0;
    const tested = files.some((o) => o.rel !== f.rel && dirname(o.rel) === dirname(f.rel) && /\.(test|spec)\./.test(o.name) && o.name.startsWith(basename(f.rel).replace(/\.[a-z]+$/, ''))) ? 1 : 0;
    return { f, score: Math.min(importers(f), 8) * 2 + sizeFit + typical + feature + primitive + tested + (/\bTODO\b|FIXME|@ts-ignore|eslint-disable/.test(f.text) ? -3 : 0) };
  });
  scored.sort((a, b) => b.score - a.score || (a.f.rel < b.f.rel ? -1 : 1));
  return { total: found.length, best: scored.slice(0, 2).map((s) => s.f) };
};

const pkgImports = (text) => [...new Set([...text.matchAll(/from\s+['"]([^./@~#][^'"]*|@[^/'"]+\/[^'"]+)['"]/g)].map((m) => m[1]))].slice(0, 7);
const aliasImports = (text) => [...new Set([...text.matchAll(/from\s+['"]((?:@|~|#)\/[^'"]*)['"]/g)].map((m) => m[1]))].slice(0, 5);
const exportsOf = (text) => [...new Set([...text.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class|type|interface)\s+([A-Za-z0-9_]+)/g)].map((m) => m[1]))].slice(0, 5);
const siblings = (f) => {
  const dir = dirname(join(root, f.rel));
  try {
    return readdirSync(dir).filter((n) => SOURCE.has(extname(n)) || !extname(n)).slice(0, 10);
  } catch {
    return [];
  }
};

const style = (name) => {
  const base = name.replace(/\.[a-z.]+$/, '');
  if (/^[A-Z][A-Za-z0-9]*$/.test(base)) return 'PascalCase';
  if (/^[a-z][A-Za-z0-9]*$/.test(base) && /[A-Z]/.test(base)) return 'camelCase';
  if (/-/.test(base)) return 'kebab-case';
  return 'single word';
};
const share = (names) => {
  const count = {};
  for (const n of names) count[style(n)] = (count[style(n)] ?? 0) + 1;
  // A one-word name (index, button) says nothing about the habit: the answer is the style of the names with several words.
  const several = Object.entries(count).filter(([name]) => name !== 'single word').sort((a, b) => b[1] - a[1]);
  const total = several.reduce((sum, [, n]) => sum + n, 0);
  if (!total) return names.length ? 'one-word names only' : 'n/a';
  return `${several[0][0]} (${Math.round((several[0][1] / total) * 100)}% of the names with several words)`;
};
const ratio = (re) => code.filter((f) => re.test(f.text)).length;
const translated = ratio(/(useTranslations?|getTranslations|\$t\(|i18n|<Trans\b|FormattedMessage|formatMessage)/);
const component = code.filter((f) => /\.(tsx|vue|svelte)$/.test(f.name));
const tests = files.filter((f) => /\.(test|spec)\./.test(f.name));
const facts = [
  ['Source folders', srcDirs.join(', ') || 'none found'],
  ['Files', `${code.length} source, ${files.length - code.length} test/story/mock`],
  ['File names', share(code.map((f) => f.name))],
  ['Component files', share(component.map((f) => f.name))],
  ['Import style', `${ratio(/from\s+['"](@|~|#)\//)} files use an alias (@/, ~/, #/), ${ratio(/from\s+['"]\.\.?\//)} use relative paths`],
  ['Exports', `${ratio(/export default/)} files use a default export, ${ratio(/export (const|function|class)/)} use named exports`],
  ['Barrels', `${code.filter((f) => /^index\.[jt]sx?$/.test(f.name) && /export \* from|export \{/.test(f.text)).length} index files re-export`],
  ['Tests', tests.length ? (tests.filter((f) => /__tests__|\/tests?\//.test(f.rel)).length * 2 > tests.length ? 'in a tests folder' : 'next to the file') : 'none found'],
  ['Translations', translated ? `${translated} files use them` : 'not used'],
  ['Styling', [ratio(/className=/) ? 'className' : '', code.some((f) => /\.module\.(css|scss)/.test(f.text)) ? 'CSS modules' : '', code.some((f) => /styled\.|styled\(/.test(f.text)) ? 'styled-components' : '', ratio(/\b(flex|grid|px-|py-|mt-|mb-|text-)[a-z0-9-]*/) > 3 ? 'utility classes (Tailwind)' : ''].filter(Boolean).join(', ') || 'n/a'],
  ['Physical vs logical CSS', `${ratio(/\b(ml|mr|pl|pr)-\d|text-(left|right)|\bleft-\d|\bright-\d/)} files use left/right classes, ${ratio(/\b(ms|me|ps|pe)-\d|text-(start|end)|\bstart-\d|\bend-\d/)} use start/end`],
];

const sections = KINDS.map(([label, matcher]) => {
  const { total, best } = pick(label);
  return { label, total, best };
}).filter((s) => s.total > 0);

let md = `# Project patterns\n\nGenerated by \`kit-patterns.mjs\` from the code that exists. Copy these examples; when an example and a rule disagree, say so.\nRegenerate after a large change with the \`pattern-miner\` skill of wajiha-kit.\n\nfingerprint: ${fingerprint}\n\n## How this project writes code\n\n| Fact | Value |\n| ---- | ----- |\n`;
for (const [k, v] of facts) md += `| ${k} | ${v} |\n`;
md += '\n## The example to copy, per kind of file\n\n';
for (const { label, total, best } of sections) {
  md += `### ${label} (${total} in the project)\n\n`;
  best.forEach((f, i) => {
    md += `${i === 0 ? '**Best example**' : 'Second example'}: \`${f.rel}\` (${lines(f)} lines, imported by ${importers(f)})\n`;
    const pk = pkgImports(f.text);
    const al = aliasImports(f.text);
    const ex = exportsOf(f.text);
    if (pk.length) md += `- libraries: ${pk.join(', ')}\n`;
    if (al.length) md += `- project imports: ${al.join(', ')}\n`;
    if (ex.length) md += `- exports: ${ex.join(', ')}\n`;
    if (i === 0) md += `- folder: \`${dirname(f.rel)}/\` holds ${siblings(f).join(', ')}\n`;
    md += '\n';
  });
}
if (!sections.length) md += 'No source files found in the source folders above. Check `srcDir` in `.claude/wajiha-kit.json`.\n';

if (flags.has('--stdout')) {
  console.log(md);
} else {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, md);
  console.log(`wrote ${relative(root, outPath)}: ${sections.length} kinds, ${code.length} source files`);
}
