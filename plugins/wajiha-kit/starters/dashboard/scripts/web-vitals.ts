export const METRICS = [
  'lcp',
  'cls',
  'tbt',
  'scrollBlocked',
  'jsBytes',
  'totalBytes',
  'requests',
  'thirdParty',
  'lazyLcp',
] as const;

export type Metric = (typeof METRICS)[number];
export type Sample = Record<Metric, number>;
export type Limits = Partial<Record<Metric, number>>;
export type Budgets = {
  runs: number;
  fail: Limits;
  warn: Limits;
  routes: Record<string, { fail?: Limits; warn?: Limits }>;
};

export function median(values: number[]): number {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? Number.NaN;
  return sorted.length % 2 === 1
    ? upper
    : ((sorted[middle - 1] ?? Number.NaN) + upper) / 2;
}

export function medianSample(samples: Sample[]): Sample {
  const of = (metric: Metric) =>
    median(samples.map((sample) => sample[metric]));
  return {
    lcp: of('lcp'),
    cls: of('cls'),
    tbt: of('tbt'),
    scrollBlocked: of('scrollBlocked'),
    jsBytes: of('jsBytes'),
    totalBytes: of('totalBytes'),
    requests: of('requests'),
    thirdParty: of('thirdParty'),
    lazyLcp: of('lazyLcp'),
  };
}

export function judge(route: string, sample: Sample, budgets: Budgets) {
  const own = budgets.routes[route] ?? {};
  const fail: Limits = { ...budgets.fail, ...own.fail };
  const warn: Limits = { ...budgets.warn, ...own.warn };
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!(sample.lcp > 0) || !(sample.jsBytes > 0)) {
    errors.push(
      `${route}: nothing was measured (LCP ${sample.lcp}, JS bytes ${sample.jsBytes})`,
    );
  }
  for (const metric of METRICS) {
    const value = sample[metric];
    const hard = fail[metric];
    const soft = warn[metric];
    if (hard !== undefined && !(value <= hard)) {
      errors.push(`${route}: ${metric} ${value} is over ${hard}`);
    } else if (soft !== undefined && !(value <= soft)) {
      warnings.push(`${route}: ${metric} ${value} is over ${soft}`);
    }
  }
  return { errors, warnings };
}
