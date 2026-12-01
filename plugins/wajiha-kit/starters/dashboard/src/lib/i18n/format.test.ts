import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  localeTag,
  normalizeDigits,
  numberFormatter,
  stripDirectionMarks,
} from './format';

const ARABIC_DIGITS = /^[٠-٩٬٫.,\s]+$/u;

describe('localeTag', () => {
  it('adds the digit system to a plain tag, and only when asked', () => {
    expect(localeTag('ar-IQ', 'latn')).toBe('ar-IQ-u-nu-latn');
    expect(localeTag('ar-IQ', 'arab')).toBe('ar-IQ-u-nu-arab');
    expect(localeTag('en-US')).toBe('en-US');
  });

  it('extends an existing -u- section and leaves a tag that already names its digits alone', () => {
    expect(localeTag('ar-u-ca-gregory', 'latn')).toBe(
      'ar-u-ca-gregory-nu-latn',
    );
    expect(localeTag('ar-IQ-u-nu-arab', 'latn')).toBe('ar-IQ-u-nu-arab');
  });
});

describe('formatNumber', () => {
  it('prints Western digits for latn in both languages', () => {
    expect(formatNumber(1234567, 'ar-IQ', { digits: 'latn' })).toMatch(
      /^1\D?234\D?567$/u,
    );
    expect(formatNumber(1234567, 'en-US', { digits: 'latn' })).toBe(
      '1,234,567',
    );
  });

  it('prints Arabic-Indic digits for arab, for any locale', () => {
    expect(formatNumber(1234567, 'ar-IQ', { digits: 'arab' })).toMatch(
      ARABIC_DIGITS,
    );
    expect(formatNumber(1234567, 'en-US', { digits: 'arab' })).toMatch(
      ARABIC_DIGITS,
    );
  });

  it('keeps the locale default when digits is left out', () => {
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
  });

  it('passes Intl options through', () => {
    expect(formatNumber(1.23456, 'en-US', { maximumFractionDigits: 2 })).toBe(
      '1.23',
    );
    expect(numberFormatter('en-US', { digits: 'latn' }).format(5)).toBe('5');
  });
});

describe('formatPercent and formatCurrency', () => {
  it('formats a fraction as a percent', () => {
    expect(
      stripDirectionMarks(formatPercent(0.25, 'en-US', { digits: 'latn' })),
    ).toBe('25%');
    expect(formatPercent(0.25, 'ar-IQ', { digits: 'arab' })).toMatch(
      /^[٠-٩]+/u,
    );
  });

  it('formats money with its currency by parts, not by string', () => {
    const parts = numberFormatter('en-US', {
      style: 'currency',
      currency: 'USD',
      digits: 'latn',
    }).formatToParts(12.5);
    expect(parts.find((part) => part.type === 'currency')?.value).toBe('$');
    expect(
      stripDirectionMarks(
        formatCurrency(12.5, 'en-US', 'USD', { digits: 'latn' }),
      ),
    ).toBe('$12.50');
  });
});

describe('formatDate', () => {
  const date = new Date(Date.UTC(2026, 10, 28, 12));

  it('prints the year in Western digits for latn and in Arabic-Indic for arab', () => {
    const options = { dateStyle: 'medium' as const, timeZone: 'UTC' };
    expect(formatDate(date, 'ar-IQ', { ...options, digits: 'latn' })).toContain(
      '2026',
    );
    expect(formatDate(date, 'ar-IQ', { ...options, digits: 'arab' })).toContain(
      '٢٠٢٦',
    );
  });

  it('takes a timestamp or an ISO string, and gives an empty string for an invalid date', () => {
    const options = {
      dateStyle: 'short' as const,
      timeZone: 'UTC',
      digits: 'latn' as const,
    };
    expect(formatDate(date.getTime(), 'en-US', options)).toBe('11/28/26');
    expect(formatDate('2026-11-28T12:00:00Z', 'en-US', options)).toBe(
      '11/28/26',
    );
    expect(formatDate('not a date', 'en-US')).toBe('');
  });
});

describe('normalizeDigits', () => {
  it('turns Arabic-Indic and Persian digits into 0-9 and leaves the rest', () => {
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
    expect(normalizeDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
    expect(normalizeDigits('٠٧٧٠ 123-abc')).toBe('0770 123-abc');
    expect(Number(normalizeDigits('١٢٣'))).toBe(123);
  });
});

describe('stripDirectionMarks', () => {
  const LRM = String.fromCodePoint(0x200e);
  const RLM = String.fromCodePoint(0x200f);
  const NARROW = String.fromCodePoint(0x202f);
  const NO_BREAK = String.fromCodePoint(0xa0);

  it('removes direction marks and narrow spaces', () => {
    expect(stripDirectionMarks(`${LRM}-5${RLM}${NARROW} د.ع`)).toBe('-5  د.ع');
    expect(stripDirectionMarks(`1${NO_BREAK}000`)).toBe('1 000');
  });
});
