// Every text colour in tokens.css on every surface it is drawn on, in light and in dark, meets WCAG AA
// (4.5:1 for body text; 3:1 for the input border, a non-text UI part). axe only sees the colours a page happens to
// draw, so a weak pair in a hidden card or an unused theme would ship. Change a pair here only with the design.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(join(process.cwd(), 'src', 'shared', 'style', 'tokens.css'), 'utf8');

/** `--name: light-dark(#light, #dark)` for every hex pair in the file. */
function tokens(): Map<string, { light: string; dark: string }> {
  const found = new Map<string, { light: string; dark: string }>();
  for (const match of CSS.matchAll(
    /--([\w-]+):\s*light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/gi,
  )) {
    const [, name, light, dark] = match;
    if (name !== undefined && light !== undefined && dark !== undefined) {
      found.set(name, { light, dark });
    }
  }
  return found;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red = 0, green = 0, blue = 0] = channels;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [high, low] = [luminance(first), luminance(second)].toSorted((a, b) => b - a);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

const SURFACES = ['bg', 'surface', 'surface-sunken'];
/** [foreground, backgrounds, minimum ratio] */
const PAIRS: [string, string[], number][] = [
  ['text', SURFACES, 4.5],
  ['text-muted', SURFACES, 4.5],
  ['primary', SURFACES, 4.5],
  ['accent', SURFACES, 4.5],
  ['danger', SURFACES, 4.5],
  ['success', SURFACES, 4.5],
  ['on-primary', ['primary'], 4.5],
  ['input-border', SURFACES, 3],
];

describe('token contrast', () => {
  const all = tokens();

  it('reads the palette', () => {
    expect(all.size).toBeGreaterThan(5);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  for (const [foreground, backgrounds, minimum] of PAIRS) {
    for (const background of backgrounds) {
      for (const theme of ['light', 'dark'] as const) {
        it(`${foreground} on ${background} (${theme}) is at least ${minimum}:1`, () => {
          const fg = all.get(foreground)?.[theme];
          const bg = all.get(background)?.[theme];
          expect(fg, `--${foreground} is missing from tokens.css`).toBeTypeOf('string');
          expect(bg, `--${background} is missing from tokens.css`).toBeTypeOf('string');
          expect(contrast(fg ?? '', bg ?? '')).toBeGreaterThanOrEqual(minimum);
        });
      }
    }
  }
});
