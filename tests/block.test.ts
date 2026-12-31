import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { hitFoe } from '../src/sim/combat';
import { FLOOR } from '../src/sim/rooms';
import { startScene } from '../src/sim/scenes';
import { AFTER, ENTRANCE, PART } from '../src/sim/scenes/block';
import { CHAMP, theChamp } from '../src/sim/scenes/champ';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, MODE, PHASE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const make = (heroes: number[], part = 0, seed = 5) => {
  const w = new World(seed, FIRST_SCENE + 5, heroes, defaultTuning());
  startScene(w, part);
  return w;
};
const idle = (w: World, n: number) => {
  for (let i = 0; i < n; i++) w.step([0, 0, 0, 0]);
};

describe('the block', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])(
    'brings the Champ after the third machine, shakes hands, and only then ends: crew %j',
    (heroes) => {
      const w = make(heroes);
      const bots = heroes.map((_, i) => new Bot(i, 5 + i));
      const seen: number[] = [];
      let champ = 0;
      let wink = false;
      let machines = 3;
      for (let n = 0; n < 60 * 300 && w.run.phase !== PHASE.done; n++) {
        w.run.bowls = 5;
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as [number, number, number, number]);
        if (seen.at(-1) !== w.run.part) seen.push(w.run.part);
        const f = theChamp(w);
        if (f && !champ) {
          champ = n;
          machines = w.foes.filter((o) => o.kind === FOE.vent).length;
        }
        if (f && w.run.part === PART.match && f.bounces === CHAMP.gas && f.mode === MODE.warn) wink = true;
      }
      expect(w.run.phase).toBe(PHASE.done);
      expect(seen).toEqual([PART.hunt, PART.dark, PART.match, PART.friend]);
      expect(machines).toBe(0);
      expect(wink).toBe(true);
      // he is still there, clean, and on his feet
      expect(theChamp(w)).toBeDefined();
    },
  );

  it('cannot be ended by anything while the Champ has not winked', () => {
    const w = make([0], PART.match);
    idle(w, ENTRANCE + 90);
    hitFoe(w, theChamp(w)!, { damage: 99999, dir: 1, push: 0, lift: 0, stunMs: 0, freezeMs: 0, who: 0, from: 'melee' });
    expect(theChamp(w)!.hp).toBeGreaterThan(0);
  });

  it('lets shots slide off and a full bar knock him dizzy', () => {
    const w = make([1], PART.match);
    idle(w, ENTRANCE + 20);
    const f = theChamp(w)!;
    const before = f.hp;
    hitFoe(w, f, { damage: 10, dir: 1, push: 0, lift: 0, stunMs: 0, freezeMs: 0, who: 0, from: 'shot' });
    expect(before - f.hp).toBeLessThan(2);
    w.run.c = 100;
    idle(w, 3);
    expect(theChamp(w)!.mode).toBe(MODE.dazed);
  });

  it('is told to duck: a hug that misses costs him', () => {
    const w = make([3], PART.match);
    idle(w, ENTRANCE + 20);
    const f = theChamp(w)!;
    const h = w.heroes[0]!;
    Object.assign(h, { x: f.x - 60, y: FLOOR, crouch: 1, hp: 100, safe: 0 });
    Object.assign(f, { mode: MODE.act, bounces: CHAMP.hug, t: 0, cling: 0, face: -1 });
    for (let n = 0; n < 60 && !f.cling; n++) {
      w.step([8, 0, 0, 0]);
      h.crouch = 1;
    }
    expect(f.cling).toBe(2);
    expect(h.hp).toBe(100);
    expect(w.run.c).toBeGreaterThan(40);
  });

  it('takes long enough to be a moment', () => {
    expect(AFTER.done).toBeGreaterThan(240);
    // a broken machine, a taste, the ember, a handshake and a shower
    expect(AFTER.done).toBeLessThan(660);
  });
});

describe('the wet dog', () => {
  it('joins whoever crouches beside him, and nobody can hurt him then', () => {
    const w = make([0]);
    const dog = w.foes.find((f) => f.kind === FOE.dog)!;
    const h = w.heroes[0]!;
    for (let n = 0; n < 200 && !dog.tag; n++) {
      Object.assign(h, { x: dog.x - 20, y: dog.y, crouch: 1, grounded: 1, hp: 100 });
      w.step([8, 0, 0, 0]);
      h.crouch = 1;
    }
    expect(dog.tag).toBe(1);
    const { hp } = dog;
    hitFoe(w, dog, { damage: 50, dir: 1, push: 0, lift: 0, stunMs: 0, freezeMs: 0, who: 0, from: 'melee' });
    expect(dog.hp).toBe(hp);
  });
});
