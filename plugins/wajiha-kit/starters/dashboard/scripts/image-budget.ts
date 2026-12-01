// The rule behind `npm run check:images`: how big a picture in the project may be. Pure, so the script and its
// test share it. The numbers are a proposal (a hero at most 150 KB, any other picture at most 100 KB, nothing above
// 300 KB), not a standard: raise one in the same commit as the picture and say why. Photos belong in WebP or AVIF;
// GIF, BMP and TIFF are refused because the same picture is far smaller in a modern format (or a video).
// Node strips the types: keep this file erasable-syntax only.

export const KB = 1024;
export const LIMITS = { hero: 150 * KB, other: 100 * KB, never: 300 * KB };
export const PICTURE = /\.(png|jpe?g|webp|avif)$/i;
export const REFUSED = /\.(gif|bmp|tiff?)$/i;

/** Files named hero-*, hero.*, *-hero.* or *-hero-* are heroes: the one big picture a page may have. */
export function isHero(file: string): boolean {
  const name = file.split(/[\\/]/).at(-1) ?? file;
  return /(^|[-_.])hero([-_.]|$)/i.test(name);
}

const kb = (bytes: number) => `${(bytes / KB).toFixed(1)} KB`;

export type Verdict = { file: string; problem: string };

/** `size` in bytes. Returns the problem, or undefined when the file is fine (or not a picture). */
export function checkPicture(file: string, size: number): string | undefined {
  if (REFUSED.test(file)) {
    return `${file}: GIF, BMP and TIFF are not allowed; use WebP or AVIF (or a video for an animation)`;
  }
  if (!PICTURE.test(file)) {
    return undefined;
  }
  if (size > LIMITS.never) {
    return `${file}: ${kb(size)} is over the ${kb(LIMITS.never)} ceiling for any picture; resize or recompress it`;
  }
  const limit = isHero(file) ? LIMITS.hero : LIMITS.other;
  if (size > limit) {
    return `${file}: ${kb(size)} is over ${kb(limit)}${isHero(file) ? ' (hero)' : ''}; resize or recompress it, or raise the limit in scripts/image-budget.ts and say why`;
  }
  return undefined;
}
