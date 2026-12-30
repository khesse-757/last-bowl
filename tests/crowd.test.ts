import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { EVERY, overFliers } from '../src/sim/scenes/crumbs';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, HERO, MODE, ZONE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { mayAttack } from '../src/sim/turns';
import { World } from '../src/sim/world';
import { STREET } from './helpers';

const world = (room: number, crew: number[]) => {
  const w = new World(1, room, crew, defaultTuning());
  w.foes = [];
  return w;
};

describe('a full crew', () => {
  /** How many may go for somebody at once. */
  const turns = (room: number, crew: number[]) => {
    const w = world(room, crew);
    let n = 0;
    while (mayAttack(w) && n < 30) {
      spawnFoe(w, FOE.sock, 300, FLOOR).mode = MODE.warn;
      n++;
    }
    return n;
  };

  it('is attacked by more of them at once in the journey, and by as many as before on the old street', () => {
    expect([[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]].map((c) => turns(FIRST_SCENE, c))).toEqual([3, 4, 7, 9]);
    expect([[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]].map((c) => turns(STREET, c))).toEqual([3, 4, 5, 6]);
  });
});

describe('nobody is safe just because he floats', () => {
  const pounces = (room: number) => {
    const w = world(room, [HERO.coach]);
    const h = w.heroes[0]!;
    const f = Object.assign(spawnFoe(w, FOE.sock, 340, FLOOR), { rest: 0, grounded: 1 });
    for (let n = 0; n < 40; n++) {
      Object.assign(h, { x: 300, y: FLOOR - 85, vx: 0, vy: 0, safe: 99 });
      w.step([0, 0, 0, 0]);
      if (f.mode === MODE.warn) return true;
    }
    return false;
  };

  it('a sock jumps up at him in the journey, and never did on the old street', () => {
    expect(pounces(FIRST_SCENE)).toBe(true);
    expect(pounces(STREET)).toBe(false);
  });

  it('a cheese drops a crumb on a flier, with its shadow first, and leaves everybody else alone', () => {
    const w = world(FIRST_SCENE + 7, [HERO.coach]);
    const h = w.heroes[0]!;
    const crumbs = () => w.zones.filter((z) => z.kind === ZONE.hazard && z.owner === 5);
    Object.assign(h, { fly: 0, fuel: EVERY * 3 - 10, y: FLOOR - 80 });
    overFliers(w);
    expect(crumbs()).toHaveLength(0);
    h.fly = 1;
    overFliers(w);
    expect(crumbs()).toHaveLength(1);
    expect(crumbs()[0]!.t).toBe(0);
  });
});
