import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { lidless } from '../src/sim/enemies/rat';
import { FLOOR } from '../src/sim/rooms';
import { FOE, HERO, PHASE, SHOT, type Hero, type SimEvent } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, STREET, world } from './helpers';

const t = defaultTuning();
type W = ReturnType<typeof world>;
const me = (w: W): Hero => w.heroes[0] as Hero;
const street = (kind: number = HERO.spider): W => {
  const w = world(STREET, [kind]);
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99 });
  me(w).x = 300;
  return w;
};
const still = (w: W, kind: number, x: number) => Object.assign(spawnFoe(w, kind, x, FLOOR), { rest: 9999, face: -1 });
const play = (w: W, bits: number, n: number): SimEvent[] => {
  const all: SimEvent[] = [];
  for (let i = 0; i < n; i++) {
    w.step([bits, 0, 0, 0]);
    all.push(...w.events.map((e) => ({ ...e })));
  }
  return all;
};
const ready = steps(t.punt.fullMs) + 2;
const count = (all: readonly SimEvent[], type: string) => all.filter((e) => e.type === type).length;

describe('the Punt', () => {
  it('a tap is still a tap, and leaves as soon as he lets go', () => {
    const w = street();
    play(w, BTN.shoot, 3);
    const seen = play(w, 0, 1);
    expect(count(seen, 'shoot')).toBe(1);
    expect(count(seen, 'punt')).toBe(0);
  });

  it('held, the ball goes knee to knee until it glows, once', () => {
    const w = street();
    const seen = play(w, BTN.shoot, 120);
    expect(count(seen, 'knee')).toBeGreaterThan(4);
    expect(count(seen, 'glows')).toBe(1);
    expect(w.shots).toHaveLength(0);
    expect(count(play(w, 0, 2), 'punt')).toBe(1);
  });

  it('goes straight through small ones and hits every one of them once', () => {
    const w = street();
    const foes = [380, 440, 500, 560].map((x) => Object.assign(still(w, FOE.sock, x), { hp: 200, max: 200 }));
    play(w, BTN.shoot, ready);
    foes.forEach((f, i) => Object.assign(f, { x: 380 + i * 60, vx: 0 }));
    play(w, 0, 40);
    for (const f of foes) expect(200 - f.hp).toBeCloseTo(t.punt.damage, 3);
  });

  it('breaks a lid for good, and knocks a big one over', () => {
    const w = street();
    const rat = Object.assign(still(w, FOE.rat, 420), { hp: 300, max: 300 });
    const gentleman = Object.assign(still(w, FOE.cologne, 480), { hp: 300, max: 300 });
    play(w, BTN.shoot, ready);
    Object.assign(rat, { x: 420, face: -1 });
    const seen = play(w, 0, 14);
    expect(count(seen, 'lidsplit')).toBe(1);
    expect(lidless(rat)).toBe(true);
    expect(gentleman.grounded).toBe(0);
  });

  it('a boss stops it', () => {
    const w = street();
    const boss = still(w, FOE.cheese, 420);
    const behind = Object.assign(still(w, FOE.sock, 520), { hp: 90, max: 90 });
    play(w, BTN.shoot, ready);
    Object.assign(boss, { x: 420, vx: 0 });
    behind.x = 520;
    expect(count(play(w, 0, 40), 'punthit')).toBe(1);
    expect(behind.hp).toBe(90);
  });

  it('held Up it climbs, picks somebody, and comes down on everybody around him', () => {
    const w = street();
    const foes = [430, 455].map((x) => Object.assign(still(w, FOE.sock, x), { hp: 200, max: 200 }));
    play(w, BTN.shoot | BTN.up, ready);
    foes.forEach((f, i) => Object.assign(f, { x: 430 + i * 25, vx: 0, rest: 9999 }));
    const seen: SimEvent[] = [];
    let top = FLOOR;
    for (let n = 0; n < 90; n++) {
      seen.push(...play(w, BTN.up, 1));
      const s = w.shots.find((o) => o.kind === SHOT.ball);
      if (s) top = Math.min(top, s.y);
    }
    expect(top).toBeLessThan(FLOOR - 130);
    expect(count(seen, 'meteor')).toBe(1);
    expect(count(seen, 'crater')).toBe(1);
    for (const f of foes) expect(f.hp).toBeLessThan(200);
  });

  it('the ball is home again in a second and a half, and in two if he runs away from it', () => {
    const home = (held: number, bits: number) => {
      const w = street();
      play(w, BTN.shoot, held);
      play(w, 0, 1);
      expect(me(w).ammo).toBe(0);
      for (let n = 1; n < 500; n++) if ((play(w, n % 40 < 30 ? bits : 0, 1), me(w).ammo)) return n;
      return 999;
    };
    for (const held of [3, ready]) {
      expect(home(held, 0)).toBeLessThan(90);
      expect(home(held, BTN.left)).toBeLessThan(120);
    }
  });
});

describe("INK's full charge", () => {
  it('hums up to a click, throws him back, and lands heavily. A tap does none of it', () => {
    const w = street(HERO.ink);
    still(w, FOE.cologne, 420);
    const up = play(w, BTN.shoot, 60);
    const hums = up.filter((e) => e.type === 'hum').map((e) => e.n);
    expect(hums.length).toBeGreaterThan(6);
    expect([...hums].sort((a, b) => a - b)).toEqual(hums);
    expect(count(up, 'charged')).toBe(1);
    const x = me(w).x;
    const out = play(w, 0, 30);
    expect(out.find((e) => e.type === 'boom')?.n).toBe(2);
    expect(count(out, 'boomhit')).toBe(1);
    expect(me(w).x).toBeLessThan(x - 5);
    const v = street(HERO.ink);
    still(v, FOE.cologne, 420);
    expect(
      play(v, BTN.shoot, 3)
        .concat(play(v, 0, 30))
        .some((e) => ['hum', 'boom', 'boomhit'].includes(e.type)),
    ).toBe(false);
  });
});
