// Three source rules that lint cannot express, checked by scripts/source-patterns.test.ts (part of `npm run test`):
//   1. an internal page link is a router <Link>, never <a href="/..."> (a plain anchor reloads the whole page,
//      drops the preload, and skips the address scheme);
//   2. a CSS animation that loops forever is gated, so a page nobody touches costs nothing.
//   3. a server function (createServerFn) is an HTTP endpoint anyone can call, so it either runs auth middleware
//      (`.middleware([...])` before `.handler(`) or says why it is open to everyone.
// A line that really needs the exception says so on the line before: `link-ok: why`, `loop-ok: why` or `public-ok: why`.
// Node strips the types: keep this file erasable-syntax only.

export type Finding = { line: number; text: string };

const lineOf = (source: string, index: number): number => source.slice(0, index).split('\n').length;
const excused = (source: string, line: number, marker: string): boolean => {
  const lines = source.split('\n');
  return [lines[line - 2], lines[line - 1]].some((text) => text?.includes(marker) === true);
};

/** `<a href="/about">` or `<a href={`/${locale}`}>`: a same-site path written on a plain anchor. */
export function internalAnchors(source: string): Finding[] {
  const found: Finding[] = [];
  const anchor = /<a\b[^>]*?\bhref=(?:"(\/(?!\/)[^"]*)"|\{\s*[`'"](\/(?!\/)[^`'"]*))/g;
  for (const match of source.matchAll(anchor)) {
    const line = lineOf(source, match.index);
    if (!excused(source, line, 'link-ok')) {
      found.push({ line, text: match[1] ?? match[2] ?? '' });
    }
  }
  return found;
}

/**
 * A rule with an infinite animation is gated when the same rule also reads a play state the page controls
 * (`animation-play-state: var(--play...)`), when its selector needs a `data-alive` / `data-rest` attribute, or
 * when it sits inside `@media (prefers-reduced-motion: no-preference)` with a play state. Anything else loops on a
 * page that is just sitting there.
 */
export function ungatedLoops(css: string): Finding[] {
  const found: Finding[] = [];
  const rule = /([^{}]*)\{([^{}]*)\}/g;
  for (const match of css.matchAll(rule)) {
    const selector = match[1] ?? '';
    const body = match[2] ?? '';
    if (!/\binfinite\b/.test(body) || selector.trim().startsWith('@keyframes')) {
      continue;
    }
    const gated =
      /animation-play-state\s*:\s*var\(--play/.test(body) || /data-(alive|rest)/.test(selector);
    const line = lineOf(css, match.index + selector.length);
    if (!gated && !excused(css, line, 'loop-ok')) {
      found.push({ line, text: selector.trim().split('\n').at(-1) ?? '' });
    }
  }
  return found;
}

/**
 * A `createServerFn(...)` chain with no `.middleware(...)` before its `.handler(...)`, and no `public-ok: why` on the
 * line before it. A route guard is not a data authorisation boundary: the server function is the endpoint.
 */
export function unguardedServerFns(source: string): Finding[] {
  const found: Finding[] = [];
  for (const match of source.matchAll(/createServerFn\s*\(/g)) {
    const line = lineOf(source, match.index);
    const handler = source.indexOf('.handler(', match.index);
    const chain = source.slice(match.index, handler === -1 ? undefined : handler);
    if (!/\.middleware\s*\(/.test(chain) && !excused(source, line, 'public-ok')) {
      found.push({ line, text: source.split('\n')[line - 1]?.trim() ?? '' });
    }
  }
  return found;
}
