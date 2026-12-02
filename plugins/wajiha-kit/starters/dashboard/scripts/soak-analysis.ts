export interface Sample {
  cycle: number;
  heapBytes: number;
  nodes: number;
  listeners: number;
}

export interface Limits {
  heapBytes: number;
  nodes: number;
  listeners: number;
  minR2: number;
}

export interface Trend {
  slope: number;
  r2: number;
}

export interface Verdict extends Trend {
  metric: 'heapBytes' | 'nodes' | 'listeners';
  limit: number;
  leak: boolean;
}

export const DEFAULT_LIMITS: Limits = {
  heapBytes: 5 * 1024,
  nodes: 0.5,
  listeners: 0.5,
  minR2: 0.7,
};

export const MIN_SAMPLES = 5;

export function trend(points: readonly (readonly [number, number])[]): Trend {
  const count = points.length;
  if (count < 2) {
    return { slope: 0, r2: 0 };
  }
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / count;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / count;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const [x, y] of points) {
    xx += (x - meanX) ** 2;
    xy += (x - meanX) * (y - meanY);
    yy += (y - meanY) ** 2;
  }
  if (xx === 0 || yy === 0) {
    return { slope: 0, r2: 0 };
  }
  return { slope: xy / xx, r2: (xy * xy) / (xx * yy) };
}

export function judge(
  samples: readonly Sample[],
  limits: Limits = DEFAULT_LIMITS,
): Verdict[] {
  if (samples.length < MIN_SAMPLES) {
    throw new Error(
      `a soak needs at least ${MIN_SAMPLES} samples, got ${samples.length}`,
    );
  }
  return (['heapBytes', 'nodes', 'listeners'] as const).map((metric) => {
    const result = trend(
      samples.map((sample) => [sample.cycle, sample[metric]] as const),
    );
    const limit = limits[metric];
    return {
      metric,
      limit,
      ...result,
      leak: result.slope > limit && result.r2 >= limits.minR2,
    };
  });
}
