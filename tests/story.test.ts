import { describe, expect, it } from 'vitest';
import { SHOTS, shotAt, STORY_STEPS } from '../src/ui/story';

describe('the opening', () => {
  it('is over in eighteen seconds and shows every picture once, in order', () => {
    expect(STORY_STEPS).toBeLessThan(18 * 60);
    const seen: number[] = [];
    for (let t = 0; t < STORY_STEPS; t++) {
      const at = shotAt(t);
      if (at && seen.at(-1) !== at.n) seen.push(at.n);
    }
    expect(seen).toEqual(SHOTS.map((_, n) => n));
    expect(shotAt(STORY_STEPS)).toBeNull();
  });
  it('gives every line at least a second to be read', () => {
    for (const s of SHOTS) if (s.words) expect(s.last - (s.at ?? 0), s.words).toBeGreaterThanOrEqual(60);
  });
});
