import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bareFormatting, isFormatModule } from './format-patterns.ts';

const SRC = join(process.cwd(), 'src');

describe('numbers and dates go through the locale module', () => {
  it('finds a bare Intl formatter and a bare toLocale call', () => {
    expect(
      bareFormatting("const f = new Intl.NumberFormat('en-US');"),
    ).toHaveLength(1);
    expect(
      bareFormatting('new Intl.DateTimeFormat(locale, { month: "long" })'),
    ).toHaveLength(1);
    expect(bareFormatting('total.toLocaleString()')).toHaveLength(1);
    expect(
      bareFormatting("const f = Intl.NumberFormat('en-US');"),
    ).toHaveLength(1);
    expect(bareFormatting("date.toLocaleDateString('ar')")).toHaveLength(1);
    expect(bareFormatting('d.toLocaleTimeString()')).toHaveLength(1);
  });

  it('reports the line of each hit', () => {
    expect(bareFormatting('a;\nb;\nx.toLocaleString();')).toEqual([
      { line: 3, text: '.toLocaleString(' },
    ]);
  });

  it('leaves the module call, case conversion, other Intl classes and an excused line alone', () => {
    for (const ok of [
      "formatNumber(5, 'en-US')",
      'name.toLocaleLowerCase()',
      'name.toLocaleUpperCase()',
      'new Intl.Collator(locale)',
      'new Intl.PluralRules(locale)',
      'const t = toLocale(language);',
      '// format-ok: the chart axis wants the raw formatter\nnew Intl.NumberFormat("en-US")',
    ]) {
      expect(bareFormatting(ok), ok).toEqual([]);
    }
  });

  it('knows the one module that may format', () => {
    expect(isFormatModule('src/lib/i18n/format.ts')).toBe(true);
    expect(isFormatModule('src/shared/lib/i18n/format.ts')).toBe(true);
    expect(isFormatModule('src/utils/format.ts')).toBe(false);
  });

  it('src has none outside the module', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .map((file) => file.split(sep).join('/'))
      .filter(
        (file) =>
          /\.tsx?$/.test(file) &&
          !/\.test\.tsx?$/.test(file) &&
          !isFormatModule(file),
      );
    const found = files.flatMap((file) =>
      bareFormatting(readFileSync(join(SRC, file), 'utf8')).map(
        (finding) =>
          `src/${file}:${finding.line} ${finding.text}: use src/shared/lib/i18n/format`,
      ),
    );
    expect(found).toEqual([]);
  });
});
