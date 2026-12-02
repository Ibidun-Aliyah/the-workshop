import { describe, expect, it } from 'vitest';
import { QUALITY } from './quality';

describe('quality profiles', () => {
  it('Low mode caps pixel ratio at 1 and turns off the expensive features', () => {
    expect(QUALITY.low.dpr).toEqual([1, 1]);
    expect(QUALITY.low.shadows).toBe(false);
    expect(QUALITY.low.antialias).toBe(false);
  });
  it('quality only ever goes up from Low to High', () => {
    expect(QUALITY.low.segments).toBeLessThan(QUALITY.medium.segments);
    expect(QUALITY.medium.segments).toBeLessThan(QUALITY.high.segments);
    expect(QUALITY.low.dpr[1]).toBeLessThanOrEqual(QUALITY.medium.dpr[1]);
    expect(QUALITY.medium.dpr[1]).toBeLessThanOrEqual(QUALITY.high.dpr[1]);
  });
});
