import { describe, expect, it } from 'vitest';
import { pack, unpack } from '../src/sim/snapshot';
import { HERO } from '../src/sim/state';
import { mash, ROOFTOP, STREET, world } from './helpers';

const crew = [HERO.jarl, HERO.coach, HERO.coach, HERO.jarl];

describe('replay', () => {
  it.each([
    ['street', STREET],
    ['rooftop', ROOFTOP],
  ])('same seed and inputs give the same bytes after 10,000 steps, %s', (_, room) => {
    const run = () => {
      const w = world(room, crew, 1234);
      const next = mash(99);
      for (let i = 0; i < 10_000; i++) w.step(next());
      return w;
    };
    const [a, b] = [run(), run()];
    expect(a.run.tick).toBe(10_000);
    expect(a.run.kills).toBeGreaterThan(3);
    expect(Buffer.from(pack(a)).equals(Buffer.from(pack(b)))).toBe(true);
  });

  it('a different seed gives a different run', () => {
    const [a, b] = [1, 2].map((seed) => {
      const w = world(STREET, crew, seed);
      const next = mash(5);
      for (let i = 0; i < 1500; i++) w.step(next());
      return Buffer.from(pack(w));
    });
    expect(a?.equals(b as Buffer)).toBe(false);
  });

  it('a restored snapshot carries on exactly like the original', () => {
    const a = world(STREET, crew, 77);
    const next = mash(3);
    for (let i = 0; i < 2500; i++) a.step(next());
    const b = world(STREET, crew, 1);
    unpack(b, pack(a));
    for (let i = 0; i < 2500; i++) {
      const now = next();
      a.step(now);
      b.step(now);
    }
    expect(Buffer.from(pack(a)).equals(Buffer.from(pack(b)))).toBe(true);
  });

  it('the network form stays under 1.5 KB in a busy fight', () => {
    const w = world(STREET, crew, 5);
    const next = mash(8);
    let most = 0;
    for (let i = 0; i < 6000; i++) {
      w.step(next());
      if (i % 3 === 0) most = Math.max(most, pack(w, false).length);
    }
    expect(most).toBeLessThan(1536);
  });

  it('a step is far under budget', () => {
    const w = world(STREET, crew, 5);
    const next = mash(8);
    const from = performance.now();
    for (let i = 0; i < 5000; i++) w.step(next());
    expect((performance.now() - from) / 5000).toBeLessThan(1);
  });
});
