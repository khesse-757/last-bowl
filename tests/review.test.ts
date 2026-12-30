import { describe, expect, it } from 'vitest';
import { Hands } from '../src/input/seats';
import { spawnFoe } from '../src/sim/enemies';
import { BTN } from '../src/sim/input';
import { LEASH } from '../src/sim/leash';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, PHASE, ZONE } from '../src/sim/state';
import { pack, unpack } from '../src/sim/snapshot';
import type { World } from '../src/sim/world';
import { STREET, world } from './helpers';

/** What the reviewer of Gate 2.5 found, so none of it comes back. */
function quiet(players: number[]): World {
  const w = world(STREET, players);
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99, wave: 2, t: 0 });
  w.foes = [];
  Object.assign(spawnFoe(w, FOE.cologne, 930, FLOOR), { hp: 9000, max: 9000, rest: 9999 });
  return w;
}
const go = (w: World, n: number, ...bits: number[]) => {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) {
    w.step([bits[0] ?? 0, bits[1] ?? 0, bits[2] ?? 0, bits[3] ?? 0]);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
};
const S = BTN.special;
const fell = (w: World, i: number) => Object.assign(w.heroes[i]!, { act: ACT.down, t: 0, hp: 0 });

describe('The Big One', () => {
  it('leaves somebody who went down on the floor', () => {
    const w = quiet([0, 1, 3]);
    w.heroes.forEach((h, i) => Object.assign(h, { special: 100, x: 150 + i * 300 }));
    go(w, 1, S);
    go(w, 108);
    go(w, 1, 0, S);
    go(w, 108);
    go(w, 1, 0, 0, S);
    fell(w, 0);
    expect(go(w, 170)).toContain('bigone');
    expect(w.heroes[0]!.act).toBe(ACT.down);
  });

  it('also comes when the last one outside the link goes down', () => {
    const w = quiet([0, 1, 3]);
    w.heroes.forEach((h, i) => Object.assign(h, { special: 100, x: 150 + i * 300 }));
    go(w, 1, S, S);
    go(w, 20);
    expect(w.run.bigT).toBe(0);
    fell(w, 2);
    expect(go(w, 170)).toContain('bigone');
  });
});

describe('Spider Run', () => {
  it('drops its riders before it leaves a friend behind, and never drags the friend', () => {
    const w = quiet([HERO.spider, HERO.coach]);
    w.run.people = 0b11;
    const [a, b] = w.heroes;
    Object.assign(a!, { x: 480, gas: 100, face: 1 });
    b!.x = 100;
    let rode = false;
    go(w, 1, BTN.support);
    for (let i = 0; i < 260; i++) {
      go(w, 1);
      rode ||= a!.act === ACT.ride;
      expect(b!.x).toBeCloseTo(100, 3);
      expect(a!.x - b!.x).toBeLessThanOrEqual(LEASH + 0.01);
    }
    expect(rode).toBe(true);
  });

  it('drives on the street, and a camp stands on it, when called from the air or from something that floats', () => {
    for (const [kind, zone] of [
      [HERO.spider, ZONE.car],
      [HERO.coach, ZONE.camp],
    ] as const) {
      // prettier-ignore
      const w = quiet([kind]);
      Object.assign(w.heroes[0]!, { y: 120, vy: 0, grounded: 0, gas: 100 });
      w.zones.push({ id: w.id(), kind: ZONE.plat, owner: 0, x: w.heroes[0]!.x, y: 150, w: 40, h: 6, t: 9, life: 200, hp: 1 });
      go(w, 1, BTN.support);
      for (let i = 0; i < 40 && !w.zones.some((z) => z.kind === zone); i++) go(w, 1);
      expect(w.zones.find((z) => z.kind === zone)?.y).toBe(FLOOR);
    }
  });
});

describe('an early Special', () => {
  it('is forgotten, even in the middle of a swing', () => {
    const w = quiet([0]);
    w.heroes[0]!.special = 41;
    go(w, 4, BTN.smash);
    expect(w.heroes[0]!.act).toBe(ACT.melee);
    go(w, 1, BTN.smash | S);
    w.heroes[0]!.special = 100;
    expect(go(w, 90, BTN.smash)).not.toContain('sign');
  });
});

describe('a shot in a snapshot', () => {
  it('comes back the same after every bounce', () => {
    const w = quiet([HERO.spider]);
    Object.assign(w.foes[0]!, { x: 560 });
    for (let i = 0; i < 200; i++) {
      go(w, 1, BTN.shoot);
      const copy = world(STREET, [HERO.spider]);
      unpack(copy, pack(w));
      expect(copy.shots.map((s) => s.roll)).toEqual(w.shots.map((s) => s.roll));
    }
  });
});

describe('gamepads coming and going', () => {
  it('a new one goes to the first person, and nobody swaps', () => {
    const h = new Hands();
    h.deal(2, [0]);
    expect(h.pads).toEqual([-1, 0]);
    h.update([0, 1]);
    expect(h.pads).toEqual([1, 0]);
  });

  it('a lost one is missed by its owner only, and the next one replaces it', () => {
    const h = new Hands();
    h.deal(2, [0, 1]);
    h.update([0]);
    expect(h.pads).toEqual([0, 1]);
    expect(h.lost()).toEqual([1]);
    h.update([0, 3]);
    expect(h.pads).toEqual([0, 3]);
    expect(h.lost()).toEqual([]);
  });
});
