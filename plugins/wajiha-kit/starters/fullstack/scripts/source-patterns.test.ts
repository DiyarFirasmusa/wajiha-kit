import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { internalAnchors, ungatedLoops } from './source-patterns.ts';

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
