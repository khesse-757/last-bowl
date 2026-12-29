import { describe, expect, it } from 'vitest';
import { AutoQuality } from '../src/render/quality';

const run = (q: AutoQuality, ms: number, seconds: number) => {
  for (let t = 0; t < seconds * 1000; t += ms) q.frame(ms);
};

describe('AutoQuality', () => {
  it('drops on a slow device and does not climb back into trouble', () => {
    const q = new AutoQuality();
    run(q, 25, 3);
    expect(q.tier).toBe(0);
    run(q, 16, 20);
    expect(q.tier).toBe(0);
  });

  it('ignores a single hiccup', () => {
    const q = new AutoQuality();
    run(q, 40, 1);
    run(q, 16, 2);
    expect(q.tier).toBe(1);
  });

  it('climbs on a fast device', () => {
    const q = new AutoQuality();
    run(q, 16, 8);
    expect(q.tier).toBe(2);
  });
});
