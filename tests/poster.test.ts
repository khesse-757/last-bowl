import { describe, expect, it } from 'vitest';
import { POSTER } from '../src/ui/poster';

const names = ['jarl', 'spider', 'ink', 'coach'] as const;

describe('the first screen on an upright phone', () => {
  it('always has all four, and all of them on the street', () => {
    for (const { layers } of POSTER) {
      expect(layers.slice(0, 4).map((l) => l.sheet)).toEqual(names);
      for (const l of layers) expect(l.y ?? 0).toBe(0);
    }
  });

  it('nobody stands in front of anybody', () => {
    for (const { layers } of POSTER) {
      const xs = layers.slice(0, 4).map((l) => l.x ?? 0);
      for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(36);
    }
  });

  it('everybody shows off once a round, and half of the time they eat', () => {
    const shows = POSTER.flatMap((s) => s.layers.filter((l) => l.clips.includes('emote')).map((l) => l.sheet));
    expect([...shows].sort()).toEqual([...names].sort());
    expect(POSTER.filter((s) => s.layers.some((l) => l.sheet === 'table'))).toHaveLength(POSTER.length / 2);
  });
});
