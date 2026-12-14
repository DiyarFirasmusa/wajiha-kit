/*
 * The one place that formats numbers and dates for a locale, and the one place that picks the digits.
 * Everything else calls these functions; `scripts/format-patterns.test.ts` fails on a bare
 * `new Intl.NumberFormat`, `new Intl.DateTimeFormat` or `toLocaleString()` anywhere else in src/.
 *
 * Digits are an explicit choice, never a side effect of the locale: `'latn'` prints 0-9, `'arab'` prints
 * Arabic-Indic digits (٠-٩). Leave `digits` out to keep what the locale itself prints. Which one a project
 * uses is a product decision: set it in one constant and pass it, do not scatter it.
 * Intl output contains invisible direction marks: compare with `formatToParts`, strip them with
 * `stripDirectionMarks` before a CSV, Excel or PDF export.
 */

export type Digits = 'latn' | 'arab';

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
const DIRECTION_MARKS = new RegExp(
  '[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]',
  'gu',
);
const NARROW_SPACES = new RegExp('[\u202F\u00A0]', 'gu');

/** `ar-IQ` with `'latn'` becomes `ar-IQ-u-nu-latn`. A tag that already names its digits is left alone. */
export function localeTag(locale: string, digits?: Digits): string {
  if (digits === undefined || /-u-(?:[a-z0-9-]+-)?nu-/iu.test(locale)) {
    return locale;
  }
  return locale.includes('-u-')
    ? `${locale}-nu-${digits}`
    : `${locale}-u-nu-${digits}`;
}

export type NumberOptions = Intl.NumberFormatOptions & { digits?: Digits };
export type DateOptions = Intl.DateTimeFormatOptions & { digits?: Digits };

export function numberFormatter(
  locale: string,
  options: NumberOptions = {},
): Intl.NumberFormat {
  const { digits, ...rest } = options;
  return new Intl.NumberFormat(localeTag(locale, digits), rest);
}

export function dateFormatter(
  locale: string,
  options: DateOptions = {},
): Intl.DateTimeFormat {
  const { digits, ...rest } = options;
  return new Intl.DateTimeFormat(localeTag(locale, digits), rest);
}

export function formatNumber(
  value: number,
  locale: string,
  options: NumberOptions = {},
): string {
  return numberFormatter(locale, options).format(value);
}

export function formatPercent(
  fraction: number,
  locale: string,
  options: NumberOptions = {},
): string {
  return numberFormatter(locale, { style: 'percent', ...options }).format(
    fraction,
  );
}

export function formatCurrency(
  value: number,
  locale: string,
  currency: string,
  options: NumberOptions = {},
): string {
  return numberFormatter(locale, {
    style: 'currency',
    currency,
    ...options,
  }).format(value);
}

/** A `Date`, a timestamp or an ISO string. An invalid date gives an empty string, never "Invalid Date". */
export function formatDate(
  value: Date | number | string,
  locale: string,
  options?: DateOptions,
): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : dateFormatter(locale, options ?? { dateStyle: 'medium' }).format(date);
}

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to 0-9: for every number, phone, id and amount input. */
export function normalizeDigits(text: string): string {
  return text.replaceAll(/[٠-٩۰-۹]/gu, (digit) => {
    const arabic = ARABIC_INDIC.indexOf(digit);
    return String(arabic === -1 ? PERSIAN.indexOf(digit) : arabic);
  });
}

/** Removes the invisible direction marks and turns narrow and no-break spaces into plain ones. */
export function stripDirectionMarks(text: string): string {
  return text.replaceAll(DIRECTION_MARKS, '').replaceAll(NARROW_SPACES, ' ');
}
