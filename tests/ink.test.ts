import { describe, expect, it } from 'vitest';
import { hurtHero } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { blastSize } from '../src/sim/ink';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, PHASE, SHOT, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, STREET, world } from './helpers';

const t = defaultTuning();
type W = ReturnType<typeof world>;
const me = (w: W, i = 0): Hero => w.heroes[i] as Hero;
const street = (heroes: number[] = [HERO.ink]) => {
  const w = world(STREET, heroes);
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99 });
  w.heroes.forEach((h, i) => (h.x = 300 + i * 30));
  return w;
};
const still = (w: W, x: number) => Object.assign(spawnFoe(w, FOE.cologne, x, FLOOR), { rest: 99999, hp: 500, max: 500 });
const lost = (f: { max: number; hp: number }) => f.max - f.hp;

describe('charged blasts', () => {
  it.each([
    ['a tap', 2, t.blast.small],
    ['half a charge', steps(t.blast.mediumMs) + 2, t.blast.medium],
    ['a full charge', steps(t.blast.fullMs) + 2, t.blast.full],
  ])('%s', (_, count, damage) => {
    const w = street();
    const f = still(w, 400);
    expect(hold(w, BTN.shoot, count)).not.toContain('shoot');
    expect(hold(w, 0, 60)).toContain('shoot');
    expect(lost(f)).toBeCloseTo(damage, 3);
    expect(me(w).charge).toBe(0);
  });

  it('a full one goes through two enemies, once each, even shoulder to shoulder', () => {
    const w = street();
    const foes = [400, 406, 440].map((x) => still(w, x));
    const seen = hold(w, BTN.shoot, steps(t.blast.fullMs) + 1);
    expect(seen.filter((e) => e === 'charged')).toHaveLength(1);
    hold(w, 0, 80);
    expect(foes.map(lost).map(Math.round)).toEqual([t.blast.full, t.blast.full, 0]);
  });

  it('a big charge makes him slow to turn', () => {
    const turn = (charge: number) => {
      const w = street();
      hold(w, BTN.right, 30);
      me(w).charge = charge;
      hold(w, BTN.left | (charge ? BTN.shoot : 0), 8);
      return me(w).vx;
    };
    expect(turn(steps(t.blast.fullMs))).toBeGreaterThan(turn(0) + 0.5);
  });

  it('a small one stops at the first', () => {
    const w = street();
    const foes = [400, 460].map((x) => still(w, x));
    hold(w, BTN.shoot, 2);
    hold(w, 0, 80);
    expect(lost(foes[1]!)).toBe(0);
  });

  it('a hit knocks the charge out of his hands', () => {
    const w = street();
    hold(w, BTN.shoot, 40);
    expect(hurtHero(w, 0, 12, -1)).toBe(true);
    // the hit freezes him for a moment first
    hold(w, BTN.shoot, 12);
    expect(me(w).act).toBe(ACT.hurt);
    expect(me(w).charge).toBe(0);
    expect(w.shots.filter((s) => s.kind === SHOT.blast)).toHaveLength(0);
    expect(blastSize(w, 0)).toBe(0);
  });
});

describe('dance kicks', () => {
  /** Presses Smash once whenever the last kick lets him. */
  const dance = (w: W, count: number) => {
    const seen: number[] = [];
    for (let n = 0; n < 400 && seen.length < count; n++) {
      w.step([n % 4 < 2 ? BTN.smash : 0, 0, 0, 0]);
      for (const e of w.events) if (e.type === 'swing') seen.push(e.n);
    }
    return seen;
  };
  it('go round and round where everyone else stops at three', () => {
    expect(dance(street(), 6)).toEqual([1, 2, 3, 1, 2, 3]);
  });
  it('fresh presses build the beat, holding the button does not', () => {
    const w = street();
    dance(w, 6);
    expect(me(w).beat).toBe(5);
    const held = street();
    hold(held, BTN.smash, 120);
    expect(me(held).beat).toBe(0);
    hold(w, 0, 90);
    dance(w, 1);
    expect(me(w).beat).toBe(0);
  });
});

describe('Living Ink', () => {
  it('three tattoos fight for a while and then go home', () => {
    const w = street();
    const f = still(w, 380);
    me(w).gas = 60;
    const seen = hold(w, BTN.support, 1);
    seen.push(...hold(w, 0, 30));
    expect(seen).toContain('ink');
    expect(w.zones.map((z) => z.kind).sort()).toEqual([ZONE.crane, ZONE.tiger, ZONE.petals]);
    expect(hold(w, 0, 200)).toContain('inkhit');
    expect(lost(f)).toBeGreaterThan(20);
    hold(w, 0, steps(t.living.lastMs));
    expect(w.zones).toHaveLength(0);
  });
  it('calling again does not double them', () => {
    const w = street();
    for (let n = 0; n < 2; n++) {
      me(w).gas = 60;
      hold(w, BTN.support, 1);
      hold(w, 0, 60);
    }
    expect(w.zones).toHaveLength(3);
  });
});

it('runs faster while a friend is down', () => {
  const far = (down: boolean) => {
    const w = street([HERO.ink, HERO.coach]);
    if (down) Object.assign(me(w, 1), { act: ACT.down, hp: 0, x: 100 });
    hold(w, BTN.right, 60);
    return me(w).x - 300;
  };
  expect(far(true)).toBeGreaterThan(far(false) * 1.2);
});
