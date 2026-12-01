import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { internalAnchors, unguardedServerFns, ungatedLoops } from './source-patterns.ts';

const SRC = join(process.cwd(), 'src');
const files = (extension: RegExp): string[] =>
  readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split(sep).join('/'))
    .filter((file) => extension.test(file) && !/\.test\.tsx?$/.test(file));

describe('internal links are <Link>', () => {
  it('finds a plain anchor to a page, written as a string or a template', () => {
    expect(internalAnchors('<a href="/en/about">About</a>')).toEqual([
      { line: 1, text: '/en/about' },
    ]);
    expect(internalAnchors('<a\n  className="x"\n  href={`/${locale}/news`}>')).toHaveLength(1);
  });

  it('leaves other hosts, fragments, mail, expressions and an excused line alone', () => {
    for (const ok of [
      '<a href="https://example.com">',
      '<a href="//cdn.example">',
      '<a href="#main">',
      '<a href={`mailto:${email}`}>',
      '<a href={swap(path)}>',
      '{/* link-ok: a full reload on purpose */}\n<a href="/en">',
      '<Link to="/$locale/about">',
    ]) {
      expect(internalAnchors(ok), ok).toEqual([]);
    }
  });

  it('src has none', () => {
    const found = files(/\.tsx$/).flatMap((file) =>
      internalAnchors(readFileSync(join(SRC, file), 'utf8')).map(
        (finding) => `src/${file}:${finding.line} <a href="${finding.text}">: use <Link>`,
      ),
    );
    expect(found).toEqual([]);
  });
});

describe('looping animations are gated', () => {
  it('finds an infinite animation with no gate', () => {
    expect(ungatedLoops('.dot {\n  animation: pulse 2s infinite;\n}')).toHaveLength(1);
  });

  it('accepts a play state from the page, an alive/rest attribute, keyframes and an excused rule', () => {
    for (const ok of [
      '.dot { animation: pulse 2s infinite; animation-play-state: var(--play, paused); }',
      '[data-alive] .dot { animation: pulse 2s infinite; }',
      '@keyframes pulse { from { opacity: 0 } to { opacity: 1 } }',
      '/* loop-ok: a spinner shown only while loading */\n.spin { animation: spin 1s infinite; }',
      '.once { animation: fade 1s 1; }',
    ]) {
      expect(ungatedLoops(ok), ok).toEqual([]);
    }
  });

  it('src has none', () => {
    const found = files(/\.css$/).flatMap((file) =>
      ungatedLoops(readFileSync(join(SRC, file), 'utf8')).map(
        (finding) => `src/${file}:${finding.line} "${finding.text}" loops forever with no gate`,
      ),
    );
    expect(found).toEqual([]);
  });
});

describe('server functions run auth or say they are public', () => {
  it('finds a server function with no middleware and no excuse', () => {
    const bare = "export const a = createServerFn({ method: 'GET' })\n  .handler(async () => 1);";
    expect(unguardedServerFns(bare)).toEqual([
      { line: 1, text: "export const a = createServerFn({ method: 'GET' })" },
    ]);
  });

  it('accepts one with middleware, however the chain is split across lines', () => {
    const guarded =
      "export const a = createServerFn({ method: 'POST' })\n  .middleware([requireUser])\n  .validator(check)\n  .handler(async () => 1);";
    expect(unguardedServerFns(guarded)).toEqual([]);
  });

  it('does not take a middleware that belongs to the next function', () => {
    const two =
      'const a = createServerFn()\n  .handler(async () => 1);\nconst b = createServerFn()\n  .middleware([requireUser])\n  .handler(async () => 2);';
    expect(unguardedServerFns(two)).toHaveLength(1);
  });

  it('accepts a function that says why it is open to everyone', () => {
    const open =
      "// public-ok: the contact form, anyone may send\nexport const a = createServerFn({ method: 'POST' })\n  .handler(async () => 1);";
    expect(unguardedServerFns(open)).toEqual([]);
  });

  it('src has none', () => {
    const found = files(/\.tsx?$/).flatMap((file) =>
      unguardedServerFns(readFileSync(join(SRC, file), 'utf8')).map(
        (finding) =>
          `src/${file}:${finding.line} ${finding.text}: add auth middleware or a "public-ok: why" line before it`,
      ),
    );
    expect(found).toEqual([]);
  });
});
