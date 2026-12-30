import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { CHAI } from '../src/sim/pickups';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, PHASE, SHOT, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { hurtHero } from '../src/sim/combat';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const t = defaultTuning();
type W = ReturnType<typeof world>;
const me = (w: W, i = 0): Hero => w.heroes[i] as Hero;
const street = (heroes: number[] = [HERO.spider], x = 300) => {
  const w = world(STREET, heroes);
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99 });
  w.heroes.forEach((h, i) => (h.x = x + i * 30));
  return w;
};
const still = (w: W, x: number) => {
  const f = spawnFoe(w, FOE.cologne, x, FLOOR);
  f.rest = 99999;
  return f;
};

describe('SPIDER', () => {
  it('the tackle slides him into the volley, and the volley launches', () => {
    const w = street();
    const f = still(w, 335);
    const x = me(w).x;
    const seen: string[] = [];
    let up = 0;
    for (let n = 0; n < 70 && seen.filter((e) => e === 'hit').length < 3; n++) {
      seen.push(...hold(w, BTN.smash, 1));
      up = f.vy;
    }
    expect(seen.filter((e) => e === 'swing')).toHaveLength(3);
    expect(me(w).x).toBeGreaterThan(x + 15);
    expect(up).toBeLessThan(0);
    expect(f.max - f.hp).toBeCloseTo(t.tackle.damage + t.flick.damage + t.volley.damage, 3);
  });

  it('a ball bounces from one foe to the next, and never twice in a row off the same one', () => {
    const w = street();
    const foes = [390, 450, 510].map((x) => still(w, x));
    const seen = hold(w, BTN.shoot, 1);
    seen.push(...hold(w, 0, 90));
    expect(seen.filter((e) => e === 'shoot')).toHaveLength(1);
    expect(seen).toContain('bounce');
    for (const f of foes) expect(f.hp).toBeLessThan(f.max);
    const total = foes.reduce((n, f) => n + f.max - f.hp, 0);
    expect(total).toBeCloseTo(t.ball.damage * (t.ball.bounces + 1), 3);
  });

  it('a ball against one foe hits once and drops', () => {
    const w = street();
    const f = still(w, 390);
    hold(w, BTN.shoot, 1);
    hold(w, 0, 120);
    expect(f.max - f.hp).toBeCloseTo(t.ball.damage, 3);
    expect(w.shots.filter((s) => s.kind === SHOT.ball)).toHaveLength(0);
  });

  it('the car crosses the street, hits everyone once, and drives off', () => {
    const w = street();
    const foes = [420, 500].map((x) => still(w, x));
    me(w).gas = 60;
    const seen = hold(w, BTN.support, 1);
    seen.push(...hold(w, 0, 60));
    expect(seen).toContain('car');
    seen.push(...hold(w, 0, 60 * 6));
    expect(seen.filter((e) => e === 'carhit')).toHaveLength(2);
    for (const f of foes) expect(f.max - f.hp).toBeCloseTo(t.car.damage, 3);
    expect(w.zones.filter((z) => z.kind === ZONE.car)).toHaveLength(0);
  });

  it('friends in the way ride along, safe, can shoot, and hop off with Jump', () => {
    const w = street([HERO.spider, HERO.coach]);
    me(w).gas = 60;
    hold(w, BTN.support, 1);
    for (let n = 0; n < 200 && me(w, 1).act !== ACT.ride; n++) hold(w, 0, 1);
    expect(me(w, 1).act).toBe(ACT.ride);
    const x = me(w, 1).x;
    expect(hold(w, 0, 20, [BTN.shoot, 0, 0])).toContain('shoot');
    expect(me(w, 1).x).toBeGreaterThan(x + 60);
    expect(hurtHero(w, 1, 20, 1)).toBe(false);
    hold(w, 0, 1, [BTN.jump, 0, 0]);
    expect(me(w, 1).act).toBe(ACT.free);
    hold(w, 0, 120);
    expect(me(w, 1).grounded).toBe(1);
  });

  it('nobody stays in a car: every seat is empty after the ride', () => {
    const w = street([HERO.spider, HERO.jarl, HERO.ink, HERO.coach]);
    me(w).gas = 60;
    hold(w, BTN.support, 1);
    let most = 0;
    for (let n = 0; n < 400; n++) {
      hold(w, 0, 1);
      most = Math.max(most, w.heroes.filter((h) => h.act === ACT.ride).length);
    }
    expect(most).toBeGreaterThanOrEqual(3);
    for (const h of w.heroes) {
      expect(h).toMatchObject({ act: ACT.free, grounded: 1 });
      expect(h.x).toBeGreaterThan(0);
      expect(h.x).toBeLessThan(w.room.width);
    }
  });

  it('throws chai to whoever is hurt, and it heals', () => {
    const w = world(KITCHEN, [HERO.spider, HERO.coach]);
    w.foes = [];
    me(w).x = 200;
    Object.assign(me(w, 1), { x: 270, hp: 30 });
    expect(hold(w, 0, 2)).toContain('chai');
    expect(w.pickups[0]?.sub).toBe(CHAI);
    expect(hold(w, 0, 90)).toContain('food');
    expect(me(w, 1).hp).toBeGreaterThanOrEqual(30 + t.chai.heals);
  });
});
