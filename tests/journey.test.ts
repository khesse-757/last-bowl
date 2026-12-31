import { describe, expect, it } from 'vitest';
import { playJourney } from '../src/bot/journey';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { goalFor, startScene } from '../src/sim/scenes';
import { fighters, limitOf, spawnIn } from '../src/sim/scenes/kit';
import { FIRST_SCENE, SCENE_ROOMS } from '../src/sim/scenes/rooms';
import { pack, unpack } from '../src/sim/snapshot';
import { hitFoe } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FOE, HERO, PHASE, ZONE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const SCENES = SCENE_ROOMS.map((r, i) => [i + 1, r.title] as const);
const CREWS: number[][] = [[2], [0, 1, 2, 3]];
const enter = (scene: number, heroes: readonly number[], seed = 3) => new World(seed, FIRST_SCENE + scene - 1, heroes, defaultTuning());

describe.each(SCENES)('scene %i, %s', (n) => {
  it('starts with five words or fewer, everybody inside, and somewhere to go', () => {
    const w = enter(n, [0, 1, 2, 3]);
    startScene(w);
    expect(w.room.scene).toBe(n);
    expect(w.room.words!.split(' ').length).toBeLessThanOrEqual(5);
    for (const h of w.heroes) {
      expect(h.x).toBeGreaterThan(0);
      expect(h.x).toBeLessThan(w.room.width);
    }
    expect(w.run.bowls).toBe(6);
    expect(() => goalFor(w, 0)).not.toThrow();
  });

  it.each(CREWS.map((c) => [c.length, c] as const))('has an end that %i robots reach, and never too many enemies', (_, crew) => {
    const [r] = playJourney(5, crew, [n]);
    expect(r!.done).toBe(true);
    expect(r!.most).toBeLessThanOrEqual(limitOf(enter(n, crew)));
  });

  it('can be finished by one person with three robot friends', () => {
    const [r] = playJourney(2, [0, 1, 2, 3], [n], 14);
    expect(r!.done).toBe(true);
    expect(r!.restarts).toBeLessThan(3);
  });

  it('plays the same twice, and carries on the same from a snapshot in the middle', () => {
    const [w, again, copy] = [3, 3, 99].map((seed) => enter(n, [0, 1, 2, 3], seed)) as [World, World, World];
    const bots = [0, 1, 2, 3].map((i) => new Bot(i, 40 + i));
    for (let t = 0; t < 1500; t++) {
      if (t === 700) unpack(copy, pack(w));
      const bits = bots.map((b) => b.think(w)) as unknown as Inputs;
      for (const one of t < 700 ? [w, again] : [w, again, copy]) one.step(bits);
    }
    expect(Buffer.from(pack(again)).equals(Buffer.from(pack(w)))).toBe(true);
    expect(Buffer.from(pack(copy)).equals(Buffer.from(pack(w)))).toBe(true);
  });
});

it('nobody can squeeze one more enemy in', () => {
  for (const [crew, most] of [
    [[0], 8],
    [[0, 1], 9],
    [[0, 1, 2], 12],
    [[0, 1, 2, 3], 14],
  ] as const) {
    // prettier-ignore
    const w = enter(4, crew);
    for (let i = 0; i < 20; i++) spawnIn(w, FOE.sock, 300, 200);
    expect(fighters(w)).toHaveLength(most);
  }
});

it('the scene is over when it is over', () => {
  const [r] = playJourney(5, [3], [1]);
  expect(r!.seconds).toBeLessThan(75);
  expect(PHASE.done).toBe(5);
});

it.each([0, 1, 2, 3])('hero %i can duck every sign and the bridge on the truck', (hero) => {
  const w = enter(5, [hero]);
  const { hp } = w.heroes[0]!;
  for (let t = 0; t < 60 * 53; t++) {
    w.foes = [];
    // barriers are for jumping, this is about heads
    w.zones = w.zones.filter((z) => z.owner !== 3);
    w.step([BTN.down, 0, 0, 0]);
  }
  expect(w.heroes[0]!.hp).toBe(hp);
});

it('nobody starts the fire escape in the Stink', () => {
  const w = enter(3, [0, 1, 2, 3]);
  const before = w.heroes.map((h) => h.hp);
  for (let t = 0; t < 60; t++) w.step([0, 0, 0, 0]);
  expect(w.heroes.map((h) => h.hp)).toEqual(before);
});

describe('the booth', () => {
  const booth = (heroes: number[] = [HERO.ink]) => {
    const w = enter(1, heroes);
    return w;
  };
  it('goes wrong by itself: the table becomes a wall, dinner leaves, and nobody is hurt before the first door rattles', () => {
    const w = booth();
    const seen: string[] = [];
    while (w.run.part < 2) {
      w.step([0, 0, 0, 0]);
      seen.push(...w.events.map((e) => e.type));
      // a deep happy sniff takes its time, and any button skips it
      expect(w.run.t).toBeLessThan(60 * 14);
    }
    for (const e of ['flicker', 'rumble', 'glass', 'roar', 'scream', 'flip'] as const) expect(seen).toContain(e);
    expect(seen.filter((e) => e === 'scream')).toHaveLength(3);
    expect(w.zones.some((z) => z.kind === ZONE.wall)).toBe(true);
    expect(w.heroes[0]!.hp).toBe(131);
  });

  it('a lantern falls on whoever is under it', () => {
    const w = booth();
    startScene(w, 1);
    const lamp = w.foes.find((f) => f.kind === FOE.lantern)!;
    const under = Object.assign(spawnFoe(w, FOE.cologne, lamp.x, 234), { rest: 9999 });
    hitFoe(w, lamp, { damage: 1, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'shot' });
    for (let t = 0; t < 60; t++) w.step([0, 0, 0, 0]);
    expect(under.hp).toBeLessThan(under.max);
    expect(w.foes).not.toContain(lamp);
  });
});

describe('the kitchen', () => {
  it('everybody comes out of a door that rattled first', () => {
    const w = enter(2, [HERO.jarl]);
    w.heroes[0]!.x = 300;
    let last = -99;
    let came = 0;
    for (let t = 0; t < 60 * 20; t++) {
      w.heroes[0]!.hp = 999;
      w.step([0, 0, 0, 0]);
      for (const e of w.events) {
        if (e.type === 'rustle') last = t;
        if (e.type === 'door') {
          came++;
          expect(t - last).toBeGreaterThanOrEqual(30);
        }
      }
    }
    expect(came).toBeGreaterThan(4);
  });

  it('ends with the Dishwasher, and the door only opens once it is scrap', () => {
    const w = enter(2, [HERO.jarl]);
    startScene(w, 2);
    Object.assign(w.heroes[0]!, { x: 1300 });
    for (let t = 0; t < 30; t++) w.step([0, 0, 0, 0]);
    const it = w.foes.find((f) => f.kind === FOE.washer)!;
    w.heroes[0]!.x = 1650;
    for (let t = 0; t < 30; t++) w.step([0, 0, 0, 0]);
    expect(w.run.phase).toBe(PHASE.fight);
    hitFoe(w, it, { damage: 99999, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'back' });
    for (let t = 0; t < 300 && w.run.phase !== PHASE.done; t++) {
      Object.assign(w.heroes[0]!, { x: 1650, hp: 100 });
      w.step([0, 0, 0, 0]);
    }
    expect(w.run.phase).toBe(PHASE.done);
  });
});
