import { describe, expect, it } from 'vitest';
import { hurtHero } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, PHASE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, STREET, world } from './helpers';

const t = defaultTuning();
const street = () => {
  const w = world(STREET, [HERO.jarl]);
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99 });
  const h = w.heroes[0] as Hero;
  h.x = 300;
  return {
    w,
    h,
    foe: (x: number, kind: number = FOE.cologne) => Object.assign(spawnFoe(w, kind, x, FLOOR), { rest: 9999, hp: 900, max: 900 }),
  };
};

describe('the shotgun', () => {
  it('has two shots, then a reload he can hear', () => {
    const { w, h } = street();
    const seen = hold(w, BTN.shoot, 60);
    expect(seen.filter((e) => e === 'blast')).toHaveLength(2);
    expect(h.ammo).toBe(0);
    const wait = hold(w, BTN.shoot, steps(t.bricks.reloadMs));
    expect(wait).toContain('snap');
    expect(wait).toContain('blast');
  });

  it('a swing of the hammer snaps one brick back in', () => {
    const { w, h } = street();
    hold(w, BTN.shoot, 32);
    expect(h.ammo).toBe(0);
    hold(w, 0, 6);
    hold(w, BTN.smash, 1);
    hold(w, 0, 14);
    expect(h.ammo).toBe(1);
  });

  it('kicks him back and throws whoever is close', () => {
    const { w, h, foe } = street();
    const f = foe(326);
    const [x, fx] = [h.x, f.x];
    hold(w, BTN.shoot, 1);
    hold(w, 0, 24);
    expect(h.x).toBeLessThan(x - 5);
    expect(f.x).toBeGreaterThan(fx + 40);
  });
});

describe('thunder god', () => {
  const thunder = () => {
    const s = street();
    s.h.special = 100;
    const ahead = s.foe(420);
    const behind = s.foe(200);
    hold(s.w, BTN.special, 1);
    for (let n = 0; n < 200 && s.h.act === ACT.signature; n++) hold(s.w, 0, 1);
    return { ...s, ahead, behind };
  };

  it('the bolt goes one way only', () => {
    const { ahead, behind } = thunder();
    expect(ahead.max - ahead.hp).toBeCloseTo(t.sign.damage[0]!, 0);
    expect(behind.hp).toBe(behind.max);
  });

  it('lasts six seconds, then he shrinks', () => {
    const { w, h } = thunder();
    expect(h.godT).toBeGreaterThan(steps(t.god.lastMs) - 90);
    expect(hold(w, 0, steps(t.god.lastMs))).toContain('shrink');
    expect(h.godT).toBe(0);
  });

  it('every hammer hit cracks into the next enemy, and nothing stops him', () => {
    const { w, h, foe } = street();
    h.godT = 300;
    const [near, next] = [foe(340), foe(440)];
    hold(w, BTN.smash, 4);
    hurtHero(w, 0, 60, -1);
    expect(h.act).toBe(ACT.melee);
    const seen = hold(w, 0, 20);
    expect(seen).toContain('zap');
    expect(near.hp).toBeLessThan(near.max);
    expect(next.max - next.hp).toBeCloseTo(t.god.zap, 3);
  });
});
