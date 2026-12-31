import { describe, expect, it } from 'vitest';
import { POSTER } from '../src/ui/start';

const names = ['jarl', 'spider', 'ink', 'coach'] as const;

describe('the first screen on an upright phone', () => {
  it('has all four, side by side, and all of them stand on the street', () => {
    expect(POSTER.layers.map((l) => l.sheet)).toEqual(names);
    for (const l of POSTER.layers) expect(l.y).toBe(0);
  });

  it('nobody stands in front of anybody', () => {
    const xs = POSTER.layers.map((l) => l.x ?? 0);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(36);
  });
});
