import { describe, expect, it } from 'vitest';
import { HEADROOM, suggestBudget } from './budget.ts';

describe('suggestBudget', () => {
  it('is the measurement plus the headroom, rounded up to 1,000 bytes', () => {
    expect(HEADROOM).toBe(0.04);
    expect(suggestBudget(94_320)).toBe(99_000);
    expect(suggestBudget(100_000, 0.1)).toBe(110_000);
  });

  it('is never below the measurement', () => {
    for (const measured of [1, 999, 1000, 150_665, 188_355]) {
      expect(suggestBudget(measured)).toBeGreaterThan(measured);
    }
  });
});
