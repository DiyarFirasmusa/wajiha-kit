// Finds numbers and dates formatted outside the one locale module (src/**/i18n/format.ts): a bare
// `new Intl.NumberFormat(...)`, `new Intl.DateTimeFormat(...)` or `.toLocaleString()` / `.toLocaleDateString()` /
// `.toLocaleTimeString()` picks its digits and calendar from whatever the machine says, so the same value prints two
// ways in one screen. A line that really needs the exception says so on the line before: `format-ok: why`.
// Checked by scripts/format-patterns.test.ts (part of `npm run test`).
// Node strips the types: keep this file erasable-syntax only.

export type Finding = { line: number; text: string };

const BARE =
  /(?:new\s+)?Intl\.(?:NumberFormat|DateTimeFormat)\s*\(|\.toLocale(?:Date|Time)?String\s*\(/g;

const lineOf = (source: string, index: number): number =>
  source.slice(0, index).split('\n').length;

export function bareFormatting(source: string): Finding[] {
  const lines = source.split('\n');
  const found: Finding[] = [];
  for (const match of source.matchAll(BARE)) {
    const line = lineOf(source, match.index);
    const excused = [lines[line - 2], lines[line - 1]].some(
      (text) => text?.includes('format-ok') === true,
    );
    if (!excused) {
      found.push({ line, text: match[0].trim() });
    }
  }
  return found;
}

/** The module that is allowed to do it. */
export const isFormatModule = (file: string): boolean =>
  /(^|\/)i18n\/format\.ts$/.test(file);
