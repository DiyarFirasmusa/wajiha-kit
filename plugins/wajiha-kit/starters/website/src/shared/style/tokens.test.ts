import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');
const css = readFileSync(join(SRC, 'shared/style/tokens.css'), 'utf8').replaceAll(/\s+/g, ' ');

const PAIR = /--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\);/gi;
const modes = [...css.matchAll(PAIR)].reduce<Record<'light' | 'dark', Map<string, string>>>(
  (all, [, name = '', light = '', dark = '']) => {
    all.light.set(name, light);
    all.dark.set(name, dark);
    return all;
  },
  { light: new Map(), dark: new Map() },
);

const channel = (value: number): number =>
  value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) =>
    channel(parseInt(hex.slice(at, at + 2), 16) / 255),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const SURFACES = ['bg', 'surface', 'surface-sunken'];
const TEXT = ['text', 'text-muted', 'primary', 'accent', 'danger', 'success'];
const CHECKS: [string, string, number][] = [
  ...SURFACES.flatMap((surface) =>
    TEXT.map((text): [string, string, number] => [text, surface, 4.5]),
  ),
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ...SURFACES.flatMap((surface): [string, string, number][] => [
    ['focus', surface, 3],
    ['input-border', surface, 3],
  ]),
];

describe('design tokens', () => {
  it.each(['light', 'dark'] as const)('%s colours meet WCAG contrast', (mode) => {
    const failures = CHECKS.flatMap(([front, back, least]) => {
      const ratio = contrast(modes[mode].get(front) ?? '', modes[mode].get(back) ?? '');
      return ratio >= least ? [] : [`${front} on ${back}: ${ratio.toFixed(2)} < ${least}`];
    });
    expect(failures).toEqual([]);
  });

  it('gives every colour token a light and a dark value', () => {
    const oneMode = [...css.matchAll(/--([\w-]+): ((?:#|rgba?\(|hsla?\(|oklch\()[^;]*);/gi)].map(
      (match) => match[1],
    );
    expect(oneMode).toEqual([]);
  });

  it('keeps colour literals out of components', () => {
    const found = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
      .filter((file) =>
        /(?:bg|text|border|fill|stroke|ring|from|to|via|outline)-\[(?:#|rgb|hsl|oklch)/.test(
          readFileSync(join(SRC, file), 'utf8'),
        ),
      );
    expect(found).toEqual([]);
  });
});
