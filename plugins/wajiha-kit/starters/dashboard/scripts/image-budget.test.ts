import { describe, expect, it } from 'vitest';
import { checkPicture, isHero, KB, LIMITS } from './image-budget.ts';

describe('picture size budget', () => {
  it('lets a small picture through', () => {
    expect(checkPicture('public/logo.png', 20 * KB)).toBeUndefined();
    expect(checkPicture('public/photo.webp', LIMITS.other)).toBeUndefined();
  });

  it('refuses a picture over 100 KB and names the limit and the file', () => {
    const problem = checkPicture('public/photo.jpg', LIMITS.other + 1);
    expect(problem).toContain('public/photo.jpg');
    expect(problem).toContain('100.0 KB');
  });

  it('gives a hero 150 KB', () => {
    expect(checkPicture('public/hero-home.webp', LIMITS.hero)).toBeUndefined();
    expect(checkPicture('public/hero-home.webp', LIMITS.hero + 1)).toContain(
      '(hero)',
    );
    expect(
      checkPicture('public/images/home-hero.avif', 120 * KB),
    ).toBeUndefined();
  });

  it('fails anything over 300 KB, hero or not', () => {
    expect(checkPicture('public/hero.png', LIMITS.never + 1)).toContain(
      'ceiling',
    );
    expect(checkPicture('public/other.png', LIMITS.never + 1)).toContain(
      'ceiling',
    );
  });

  it('refuses GIF, BMP and TIFF whatever their size', () => {
    for (const file of ['a.gif', 'b.BMP', 'c.tiff', 'd.tif']) {
      expect(checkPicture(`public/${file}`, 1), file).toContain('not allowed');
    }
  });

  it('ignores files that are not pictures, however large', () => {
    expect(checkPicture('public/data.json', 5000 * KB)).toBeUndefined();
    expect(checkPicture('public/logo.svg', 5000 * KB)).toBeUndefined();
  });

  it('knows a hero by its name, not by a word inside another word', () => {
    expect(isHero('hero.png')).toBe(true);
    expect(isHero('public/a/hero-ar.png')).toBe(true);
    expect(isHero('og-hero.png')).toBe(true);
    expect(isHero('heron.png')).toBe(false);
    expect(isHero('superhero.png')).toBe(false);
  });
});
