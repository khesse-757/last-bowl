import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { showsWay } from '../src/sim/enemies/rat';
import { FLOOR } from '../src/sim/rooms';
import { FOE, HERO, MODE, type Foe } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { wordFor } from '../src/ui/words';
import { BTN, hold, KITCHEN, world } from './helpers';

const ALL = [HERO.jarl, HERO.spider, HERO.ink, HERO.coach];
const room = (hero: number, kind: number, gap = 60) => {
  const w = world(KITCHEN, [hero]);
  w.run.a = 1;
  w.safeMode = true;
  w.heroes[0]!.x = 400;
  w.heroes[0]!.gas = 0;
  w.foes = [];
  const f = Object.assign(spawnFoe(w, kind, 400 + gap, FLOOR), { rest: 9999, face: -1 });
  return { w, f };
};
/** Plays until he is hurt. True if he ever was. */
const hurts = (w: World, f: Foe, plan: (t: number) => number, steps = 90): boolean => {
  const { hp } = f;
  for (let t = 0; t < steps; t++) {
    hold(w, plan(t), 1);
    if (f.hp < hp) return true;
  }
  return false;
};
/** COACH dives at an angle, so he starts from where he stands. */
const dive = (t: number) => (t < 14 ? BTN.jump : t === 20 ? BTN.smash : 0);
const overHim = (t: number) => (t < 14 ? BTN.jump | BTN.right : t === 20 ? BTN.smash : t < 20 ? BTN.right : 0);

describe.each(ALL)('hero %i has an answer to the Lid Rat', (hero) => {
  it('swinging at the lid only makes a noise, and then an arrow shows the way', () => {
    const { w, f } = room(hero, FOE.rat, 34);
    const { hp } = f;
    expect(showsWay(f)).toBe(false);
    for (let t = 0; t < 80 && !showsWay(f); t++) {
      hold(w, t % 12 < 2 ? BTN.smash : 0, 1);
      f.x = w.heroes[0]!.x + 34;
    }
    expect(f.hp).toBe(hp);
    expect(showsWay(f)).toBe(true);
  });

  it('a jump and Smash comes down on his head', () => {
    const { w, f } = room(hero, FOE.rat, 62);
    expect(hurts(w, f, hero === HERO.coach ? dive : overHim)).toBe(true);
  });

  it('a shove that misses leaves him open for a second and a half, to any swing from the front', () => {
    const { w, f } = room(hero, FOE.rat, 30);
    Object.assign(f, { mode: MODE.dazed, t: 0 });
    let open = 0;
    for (; f.mode === MODE.dazed && open < 300; open++) hold(w, 0, 1);
    expect(open).toBeGreaterThan(90);
    Object.assign(f, { mode: MODE.dazed, t: 0, x: w.heroes[0]!.x + 30 });
    expect(hurts(w, f, (t) => (t === 0 ? BTN.smash : 0))).toBe(true);
  });
});

describe.each(ALL)('hero %i has an answer to the Fruit Flies', (hero) => {
  it('a plain Smash works', () => {
    const { w, f } = room(hero, FOE.flies, 28);
    expect(hurts(w, f, (t) => (t % 20 === 0 ? BTN.smash : 0))).toBe(true);
  });

  it('a gas boost makes them cough and drop, and there they lie', () => {
    const { w, f } = room(hero, FOE.flies, 6);
    Object.assign(f, { hp: 500, max: 500 });
    f.y = FLOOR - 60;
    const h = w.heroes[0]!;
    h.gas = 100;
    hold(w, BTN.jump, 6);
    hold(w, 0, 3);
    hold(w, BTN.jump, 4);
    hold(w, 0, 3);
    const seen = [...hold(w, BTN.jump, 4), ...hold(w, 0, 40)];
    expect(seen).toContain('cough');
    expect(f.mode).toBe(MODE.dazed);
    expect(f.y).toBeGreaterThan(FLOOR - 4);
  });
});

it('a single shot goes through the flies, and the game says so', () => {
  const { w, f } = room(HERO.coach, FOE.flies, 100);
  const { hp } = f;
  const words: string[] = [];
  for (let t = 0; t < 60; t++) {
    w.step([BTN.shoot, 0, 0, 0]);
    f.x = 500;
    words.push(...w.events.map((e) => wordFor(e)?.[0] ?? ''));
  }
  expect(f.hp).toBe(hp);
  expect(words).toContain('MISS');
});
