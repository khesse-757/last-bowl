import { describe, expect, it } from 'vitest';
import { aimedAt } from '../src/sim/aim';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { FOE, HERO, type Hero } from '../src/sim/state';
import { BTN, world } from './helpers';

/** One hero, and one thing that stands still at this distance and height. */
const range = (hero: number, dx: number, up: number, aim = 15) => {
  const w = world(0, [hero]);
  w.foes = [];
  w.run.aim = aim;
  const h = w.heroes[0] as Hero;
  Object.assign(h, { x: 200, y: FLOOR, face: 1 });
  const f = Object.assign(spawnFoe(w, FOE.vent, 200 + dx, FLOOR - up), { hp: 500, max: 500 });
  return { w, h, f };
};
const hits = (hero: number, dx: number, up: number, aim: number, bits: number = BTN.shoot) => {
  const { w, h, f } = range(hero, dx, up, aim);
  for (let n = 0; n < 200; n++) {
    h.x = 200;
    Object.assign(f, { x: 200 + dx, y: FLOOR - up, vx: 0, vy: 0 });
    // INK lets go now and then, everybody else taps
    w.step([n % 12 < 8 ? bits : 0, 0, 0, 0]);
  }
  return 500 - f.hp;
};

describe('Aim Help', () => {
  it.each([HERO.jarl, HERO.spider, HERO.ink, HERO.coach])('hero %i hits somebody above him without aiming up', (hero) => {
    const [dx, up] = hero === HERO.jarl ? [62, 52] : [150, 78];
    const helped = hits(hero, dx, up, 15);
    expect(helped).toBeGreaterThan(20);
    // cards and balls always leaned a little by themselves
    if (hero === HERO.jarl || hero === HERO.ink) expect(hits(hero, dx, up, 0)).toBeLessThan(helped * 0.3);
  });

  it('looks up when you aim up, and never behind you', () => {
    const { w, f } = range(HERO.ink, 20, 120);
    expect(aimedAt(w, 0, 0)).toBeNull();
    expect(aimedAt(w, 0, BTN.up)).toBe(f);
    f.x = 100;
    f.y = FLOOR;
    expect(aimedAt(w, 0, 0)).toBeNull();
  });

  it('takes the nearer one, leaves a crouching hero alone, and is off when it is off', () => {
    const { w, h, f } = range(HERO.coach, 160, 0);
    const near = Object.assign(spawnFoe(w, FOE.vent, 270, FLOOR - 20), { hp: 500 });
    expect(aimedAt(w, 0, 0)).toBe(near);
    near.x = 420;
    expect(aimedAt(w, 0, 0)).toBe(f);
    h.crouch = 20;
    expect(aimedAt(w, 0, 0)).toBeNull();
    h.crouch = 0;
    w.run.aim = 14;
    expect(aimedAt(w, 0, 0)).toBeNull();
  });
});
