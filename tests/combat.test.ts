import { describe, expect, it } from 'vitest';
import { hurtHero } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, MODE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const me = (w: ReturnType<typeof world>, i = 0): Hero => w.heroes[i] as Hero;

/** A hero alone with one foe who will not start anything. */
function duel(kind: number, foe: number, gap: number, room = KITCHEN) {
  const w = world(room, [kind]);
  w.foes = [];
  const f = spawnFoe(w, foe, me(w).x + gap, FLOOR);
  f.rest = 9999;
  return { w, f, h: me(w) };
}

describe('damage', () => {
  it('a close press swings the hammer for exactly its tuned damage', () => {
    const { w, f, h } = duel(HERO.jarl, FOE.cologne, 40);
    hold(w, BTN.attack, 1);
    expect(h.act).toBe(ACT.melee);
    hold(w, 0, 12);
    expect(f.hp).toBeCloseTo(f.max - defaultTuning().hammer1.damage, 3);
  });

  it('a far press shoots instead', () => {
    const { w, h } = duel(HERO.coach, FOE.cologne, 150);
    expect(hold(w, BTN.attack, 1)).toContain('shoot');
    expect(h.act).toBe(ACT.free);
  });

  it('freeze and shake grow with the hit, inside 60 to 100 ms', () => {
    const t = defaultTuning();
    for (const chain of [
      [t.hammer1, t.hammer2, t.hammer3],
      [t.jab1, t.jab2, t.jab3],
    ]) {
      const [a, b, c] = chain as [typeof t.jab1, typeof t.jab1, typeof t.jab1];
      expect(c.freezeMs).toBeGreaterThan(b.freezeMs);
      expect(b.freezeMs).toBeGreaterThanOrEqual(a.freezeMs);
      expect(c.shake).toBeGreaterThan(a.shake);
      expect(a.freezeMs).toBeGreaterThanOrEqual(60);
      expect(c.freezeMs).toBeLessThanOrEqual(100);
    }
  });

  it('the third hammer hit launches', () => {
    const { w, f } = duel(HERO.jarl, FOE.sock, 40);
    f.hp = f.max = 500;
    let top = FLOOR;
    for (let i = 0; i < 130; i++) {
      w.step([BTN.attack, 0, 0, 0]);
      top = Math.min(top, f.y);
    }
    expect(FLOOR - top).toBeGreaterThan(30);
  });

  it('a hurt hero is safe for a moment, then not', () => {
    const w = world();
    expect(hurtHero(w, 0, 10, 1)).toBe(true);
    expect(hurtHero(w, 0, 10, 1)).toBe(false);
    hold(w, 0, steps(defaultTuning().hurt.safeMs) + 12);
    expect(hurtHero(w, 0, 10, 1)).toBe(true);
  });

  it('a natural 20 hurts four times as much', () => {
    const w = world(KITCHEN, [HERO.coach], 3);
    w.foes = [];
    const f = spawnFoe(w, FOE.cologne, me(w).x + 120, FLOOR);
    const seen = new Map<number, number>();
    for (let i = 0; i < 6000 && !(seen.has(20) && seen.has(10)); i++) {
      Object.assign(f, { hp: 5000, x: me(w).x + 120, y: FLOOR, mode: MODE.stunned, stun: 90, freeze: 0, mark: 0 });
      w.step([BTN.attack, 0, 0, 0]);
      const roll = w.events.find((e) => e.type === 'roll');
      const hit = w.events.find((e) => e.type === 'hit');
      if (roll && hit) seen.set(roll.n, hit.n);
    }
    const { damage, critTimes } = defaultTuning().cards;
    expect(seen.get(20)).toBeCloseTo(damage * critTimes, 3);
    expect(seen.get(10)).toBeCloseTo(damage, 3);
  });
});

describe('foes', () => {
  it('a sock warns before it leaps, and a fart shakes it off', () => {
    const { w, f, h } = duel(HERO.coach, FOE.sock, 60, STREET);
    f.rest = 0;
    const seen = hold(w, 0, 90);
    expect(seen.indexOf('warn')).toBeGreaterThanOrEqual(0);
    expect(seen.indexOf('warn')).toBeLessThan(seen.indexOf('cling'));
    expect(f.mode).toBe(MODE.cling);
    h.gas = 100;
    hold(w, BTN.jump, 8);
    hold(w, 0, 4);
    hold(w, BTN.jump, 6);
    expect(f.mode).not.toBe(MODE.cling);
  });

  it('scent stops cards, but there is always a gap before the next spray', () => {
    const t = defaultTuning().cologne;
    expect(t.restMs + t.warnMs).toBeGreaterThan(t.sprayMs);
  });

  it('the cheese splits in two, and beating both halves clears the wave', () => {
    const { w, f } = duel(HERO.jarl, FOE.cheese, 200, STREET);
    Object.assign(w.run, { wave: 5, phase: 2, spawned: 99 });
    f.hp = 1;
    me(w).gas = 100;
    w.safeMode = true;
    hold(w, BTN.special, steps(defaultTuning().bigOne.holdMs) + 3);
    expect(w.foes.filter((o) => o.kind === FOE.halfCheese)).toHaveLength(2);
    for (const o of w.foes) o.hp = Math.min(o.hp, 1);
    me(w).gas = 100;
    hold(w, 0, 20);
    expect(hold(w, BTN.special, 90)).toContain('cleared');
  });
});
