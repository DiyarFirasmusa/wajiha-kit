import { describe, expect, it } from 'vitest';
import { judge, type Sample, trend } from './soak-analysis';

const series = (value: (cycle: number) => number): Sample[] =>
  Array.from({ length: 10 }, (_, index) => {
    const cycle = (index + 1) * 5;
    return { cycle, heapBytes: 1000, nodes: value(cycle), listeners: 200 };
  });

const leaks = (samples: Sample[]) =>
  judge(samples)
    .filter((verdict) => verdict.leak)
    .map((verdict) => verdict.metric);

describe('soak analysis', () => {
  it('fits a straight line exactly', () => {
    expect(
      trend([
        [0, 1],
        [1, 3],
        [2, 5],
      ]),
    ).toEqual({ slope: 2, r2: 1 });
  });

  it('passes a flat series', () => {
    expect(leaks(series(() => 500))).toEqual([]);
  });

  it('fails nodes that rise every cycle', () => {
    expect(leaks(series((cycle) => 500 + cycle * 3))).toEqual(['nodes']);
  });

  it('passes growth under the limit', () => {
    expect(leaks(series((cycle) => 500 + cycle * 0.2))).toEqual([]);
  });

  it('passes noise with no trend', () => {
    expect(leaks(series((cycle) => 500 + (cycle % 10 === 0 ? 40 : 0)))).toEqual(
      [],
    );
  });

  it('refuses to judge too few samples', () => {
    expect(() => judge(series(() => 1).slice(0, 4))).toThrow(/at least 5/);
  });
});
