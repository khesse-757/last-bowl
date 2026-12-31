import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, ZONE, type Foe } from '../src/sim/state';
import { BTN, hold, STREET, world } from './helpers';

const above = (high: number) => {
  const w = world(STREET, [HERO.jarl]);
  w.foes = [];
  const h = w.heroes[0]!;
  Object.assign(h, { x: 300, y: FLOOR - high, vy: 0, grounded: 0, ledge: 0 });
  return { w, h };
};
const foe = (w: ReturnType<typeof world>, x: number, y = FLOOR): Foe =>
  Object.assign(spawnFoe(w, FOE.cologne, x, y), { rest: 9999, hp: 500, max: 500, grounded: 1 });

describe('Sky Hammer', () => {
  it('hangs for a beat, then falls like a building and gets stuck', () => {
    const { w, h } = above(110);
    hold(w, BTN.smash, 1);
    expect(h.act).toBe(ACT.melee);
    const y = h.y;
    hold(w, 0, 10);
    expect(Math.abs(h.y - y)).toBeLessThan(14);
    const seen = hold(w, 0, 21);
    expect(seen).toContain('skyhammer');
    expect(h).toMatchObject({ y: FLOOR, grounded: 1, act: ACT.melee });
    hold(w, 0, 26);
    expect(h.act).toBe(ACT.free);
  });

  it('sends a wave both ways that lifts whoever stands there, once', () => {
    const { w } = above(120);
    const [left, right, away] = [foe(w, 235), foe(w, 390), foe(w, 560)];
    hold(w, BTN.smash, 1);
    hold(w, 0, 50);
    expect(left.hp).toBeLessThan(500);
    expect(right.hp).toBeCloseTo(left.hp, 1);
    expect(away.hp).toBe(500);
    expect(w.zones.some((z) => z.kind === ZONE.quake)).toBe(false);
  });

  it('is stronger and longer from higher up', () => {
    const run = (high: number) => {
      const { w } = above(high);
      const [near, far] = [foe(w, 370), foe(w, 446)];
      hold(w, BTN.smash, 1);
      hold(w, 0, 60);
      return [500 - near.hp, 500 - far.hp] as const;
    };
    const [low, high] = [run(20), run(170)];
    expect(high[0]).toBeGreaterThan(low[0] * 1.4);
    expect(low[1]).toBe(0);
    expect(high[1]).toBeGreaterThan(0);
  });

  it('hits whoever is right below him harder than the wave does', () => {
    const { w } = above(120);
    const [under, beside] = [foe(w, 308), foe(w, 378)];
    hold(w, BTN.smash, 1);
    hold(w, 0, 50);
    expect(500 - under.hp).toBeGreaterThan(500 - beside.hp);
  });

  it('works out of a plain short jump as well', () => {
    const { w } = above(0);
    hold(w, 0, 10);
    hold(w, BTN.jump, 6);
    hold(w, 0, 6);
    expect(hold(w, BTN.smash, 1)).toContain('skyhang');
    expect(hold(w, 0, 60)).toContain('skyhammer');
  });
});
