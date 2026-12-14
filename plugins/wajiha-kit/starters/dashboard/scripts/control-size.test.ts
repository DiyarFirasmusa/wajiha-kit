import { describe, expect, it } from 'vitest';
import { DENSITY } from '../src/shared/style/tokens/foundation.ts';

const MINIMUM = 24;

describe('touch targets', () => {
  it.each(Object.entries(DENSITY))(
    'every %s control height is at least 24px',
    (_, heights) => {
      const small = Object.entries(heights).filter(
        ([, value]) => !(Number(value.replace('px', '')) >= MINIMUM),
      );
      expect(small).toEqual([]);
    },
  );
});
