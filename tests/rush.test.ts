import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Inputs } from '../src/sim/input';
import { got, MINUTE } from '../src/sim/scenes/minute';
import { FIRST_SCENE, RUSH } from '../src/sim/scenes/rooms';
import { AWAY, scoreOf } from '../src/sim/scenes/rush';
import { edgeAt, PATTERNS, ROOFS, SPOTS, timeAt } from '../src/sim/scenes/rushCourse';
import { pack } from '../src/sim/snapshot';
import { ACT, PHASE } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { world } from './helpers';

const HEROES = ['JARL', 'SPIDER', 'INK', 'COACH'];
const room = (crew: number[] = [0], seed = 3): World => world(FIRST_SCENE + RUSH - 1, crew, seed);
/** A way through that `tools/rushway.ts` found: buttons, and for how many steps. */
const wayOf = (hero: number): number[] =>
  (JSON.parse(readFileSync(new URL(`./ways/rush-${hero}.json`, import.meta.url), 'utf8')) as [number, number][]).flatMap(([bits, n]) =>
    Array.from({ length: n }, () => bits),
  );
const play = (w: World, way: readonly number[]): World => {
  for (const bits of way) w.step([bits, 0, 0, 0] as Inputs);
  return w;
};

describe('the course', () => {
  it('has a hundred lanterns in patterns, from left to right', () => {
    expect(SPOTS).toHaveLength(100);
    expect(PATTERNS.every((p) => p.length > 1)).toBe(true);
    for (const s of SPOTS) expect(s.y).toBeGreaterThan(30);
  });
  it('gets a little faster every twenty seconds, and the last roof is long enough', () => {
    const speed = [600, 1800, 3000].map((t) => edgeAt(t + 1) - edgeAt(t));
    expect(speed[1]).toBeGreaterThan(speed[0]!);
    expect(speed[2]).toBeGreaterThan(speed[1]!);
    expect(timeAt(edgeAt(2345))).toBeCloseTo(2345);
    const last = ROOFS.at(-1)!;
    expect(last.x + last.w).toBeGreaterThan(edgeAt(MINUTE) + 480);
  });
});

describe('one minute', () => {
  it('is exactly one minute, whatever somebody does', () => {
    for (const way of [[], wayOf(0)]) {
      const w = room();
      let n = 0;
      while (!w.run.part) {
        w.step([way[n] ?? 0, 0, 0, 0] as Inputs);
        n++;
      }
      expect(n).toBe(MINUTE);
    }
  });
  it('is the same minute twice', () => {
    const [a, b] = [1, 1].map(() => pack(play(room([2]), wayOf(2)), false).slice());
    expect(a).toEqual(b);
  });
  it.each([0, 1, 2, 3])('hero %i can get all hundred and the golden one', (hero) => {
    const w = play(room([hero]), wayOf(hero));
    const missed = SPOTS.map((_, n) => n).filter((n) => !got(w, n));
    expect(missed, HEROES[hero]).toEqual([]);
    expect(scoreOf(w)).toBe(101);
  });
  it('drops whoever falls back in two seconds later, and then it ends by itself', () => {
    const w = room();
    let down = 0;
    let drops = 0;
    for (let n = 0; n < MINUTE + 200 && w.run.phase !== PHASE.done; n++) {
      w.step([0, 0, 0, 0]);
      if (w.heroes[0]!.act === ACT.down) down++;
      if (w.events.some((e) => e.type === 'dropped')) {
        expect(down).toBeLessThanOrEqual(AWAY + 1);
        down = 0;
        drops++;
      }
    }
    expect(drops).toBeGreaterThan(2);
    expect(w.run.phase).toBe(PHASE.done);
    expect(w.run.mark + w.run.d).toBe(100);
  });
});
