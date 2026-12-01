// How to set a bundle budget: measure, then add headroom. check:bundle prints this next to every page, so a
// budget is always "the measured size plus 4%, rounded up to the next 1,000 bytes", never a guess.
export const HEADROOM = 0.04;

/** `measured` in gzip bytes. Node strips the types: keep this file erasable-syntax only. */
export function suggestBudget(
  measured: number,
  headroom: number = HEADROOM,
): number {
  return Math.ceil(Math.round(measured * (1 + headroom)) / 1000) * 1000;
}
