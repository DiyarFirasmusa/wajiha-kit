import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type Budgets,
  judge,
  median,
  medianSample,
  METRICS,
  type Sample,
} from './web-vitals.ts';

const good: Sample = {
  lcp: 2000,
  cls: 0,
  tbt: 100,
  scrollBlocked: 0,
  jsBytes: 100_000,
  totalBytes: 200_000,
  requests: 20,
  thirdParty: 0,
  lazyLcp: 0,
};

const budgets: Budgets = {
  runs: 3,
  fail: { lcp: 4000, jsBytes: 170_000, lazyLcp: 0 },
  warn: { lcp: 2500 },
  routes: { '/big': { fail: { jsBytes: 250_000 } } },
};

describe('web vitals budgets', () => {
  it('takes the median of the runs', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(
      medianSample([good, { ...good, lcp: 9000 }, { ...good, lcp: 2100 }]).lcp,
    ).toBe(2100);
  });

  it('passes a page inside its budgets', () => {
    expect(judge('/a', good, budgets)).toEqual({ errors: [], warnings: [] });
  });

  it('warns on a slow page and fails on a very slow one', () => {
    expect(judge('/a', { ...good, lcp: 3000 }, budgets).warnings).toHaveLength(
      1,
    );
    expect(judge('/a', { ...good, lcp: 5000 }, budgets).errors).toEqual([
      '/a: lcp 5000 is over 4000',
    ]);
  });

  it('fails a lazy LCP image and lets one route have its own limit', () => {
    expect(judge('/a', { ...good, lazyLcp: 1 }, budgets).errors).toHaveLength(
      1,
    );
    expect(
      judge('/a', { ...good, jsBytes: 200_000 }, budgets).errors,
    ).toHaveLength(1);
    expect(
      judge('/big', { ...good, jsBytes: 200_000 }, budgets).errors,
    ).toEqual([]);
  });

  it('fails a page that stutters while it scrolls', () => {
    const strict: Budgets = { ...budgets, fail: { scrollBlocked: 150 } };
    expect(judge('/a', { ...good, scrollBlocked: 400 }, strict).errors).toEqual(
      ['/a: scrollBlocked 400 is over 150'],
    );
  });

  it('fails when nothing was measured', () => {
    expect(judge('/a', { ...good, lcp: 0 }, budgets).errors).toHaveLength(1);
  });

  it('has a budget file that names only known metrics', () => {
    const file: Budgets = JSON.parse(
      readFileSync('web-vitals.budgets.json', 'utf8'),
    );
    const limits = [file, ...Object.values(file.routes)].flatMap((entry) =>
      Object.keys({ ...entry.fail, ...entry.warn }),
    );
    expect(
      limits.filter((name) => !METRICS.some((metric) => metric === name)),
    ).toEqual([]);
    expect(file.runs).toBeGreaterThanOrEqual(3);
  });
});
