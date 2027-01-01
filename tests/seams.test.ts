import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { tryAgain } from '../src/sim/bowls';
import { STEP } from '../src/sim/scenes/finale';
import { startScene } from '../src/sim/scenes';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { RUN, SWAT } from '../src/sim/scenes/blue/plan';
import { swat } from '../src/sim/scenes/blue/weapons';
import { BTN } from '../src/sim/input';
import { ACT, PHASE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

/** The fastest anybody flies: COACH's dive is 9, the jump to the moon is 12. */
const FLIES = 12.5;
const NAMES = Object.keys(STEP);

/** Robots play the whole last scene. The furthest anybody moved in one step, around every change. */
function play(crew: number[], seed: number): { far: Map<string, number>; parts: Set<number>; ended: boolean } {
  const w = new World(seed, FIRST_SCENE + 7, crew, defaultTuning());
  w.run.spice = 0;
  startScene(w, 0);
  const bots = crew.map((_, i) => new Bot(i, seed + i * 101));
  const far = new Map<string, number>();
  const parts = new Set<number>();
  let lost = 0;
  for (let n = 0; n < 60 * 900 && w.run.phase !== PHASE.done; n++) {
    const { part, bowls } = w.run;
    const before = w.heroes.map((h) => [h.x, h.y, h.act] as const);
    w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as [number, number, number, number]);
    parts.add(w.run.part);
    // a new bowl and Big Coo put somebody somewhere else on purpose
    if (w.events.some((e) => e.type === 'bowl' || e.type === 'coocatch') || w.run.bowls !== bowls) lost = 3;
    if (w.run.phase === PHASE.over) {
      tryAgain(w);
      lost = 3;
    }
    if (lost-- > 0) continue;
    const between = [STEP.breath, STEP.leap, STEP.fall, STEP.melts, STEP.over, STEP.rises, STEP.last, STEP.dinner] as number[];
    if (part === w.run.part && !between.includes(part) && w.run.partT > 60) continue;
    const key = `${NAMES[part]} > ${NAMES[w.run.part]}`;
    w.heroes.forEach((h, i) => {
      // SPIDER jumps on his board and everybody grabs a ledge. Hopping off again is the same. That is a move and not a cut
      if (h.on && h.act !== ACT.ride && before[i]![2] !== ACT.ride && h.act !== ACT.ledge)
        far.set(key, Math.max(far.get(key) ?? 0, Math.hypot(h.x - before[i]![0], h.y - before[i]![1])));
    });
  }
  return { far, parts, ended: w.run.phase === PHASE.done };
}

describe('nobody is ever put somewhere between two parts', () => {
  for (const crew of [[0], [1], [2], [3], [0, 1, 2, 3]])
    it(`with ${crew.map((k) => ['JARL', 'SPIDER', 'INK', 'COACH'][k]).join(', ')}`, { timeout: 60000 }, () => {
      const { far, parts, ended } = play(crew, 4);
      expect(ended).toBe(true);
      expect(parts.size).toBe(NAMES.length);
      expect([...far].filter(([, d]) => d > FLIES)).toEqual([]);
    });
});

describe('on the way', () => {
  const at = (part: number, kind = 0): World => {
    const w = new World(3, FIRST_SCENE + 7, [kind], defaultTuning());
    w.run.spice = 0;
    startScene(w, part);
    return w;
  };

  /** The eye opens under him, and in he goes. */
  const falling = (): World => {
    const w = at(STEP.surface);
    w.run.partT = RUN.eye - 30;
    for (let n = 0; n < 60 * 8 && w.run.part !== STEP.fall; n++) w.step([0, 0, 0, 0]);
    expect(w.run.part).toBe(STEP.fall);
    return w;
  };

  it('you steer while you fall through the cheese, and nobody can fall past the way in', () => {
    const [left, right] = [BTN.left, BTN.right].map((held) => {
      const w = falling();
      for (let n = 0; n < 90; n++) w.step([held, 0, 0, 0]);
      return w.heroes[0]!.x;
    });
    expect(right! - left!).toBeGreaterThan(80);
    const w = falling();
    let n = 0;
    for (; n < 60 * 6 && w.run.part === STEP.fall; n++) w.step([0, 0, 0, 0]);
    expect(w.run.part).toBe(STEP.inside);
    expect(n / 60).toBeLessThan(4);
  });

  it('the moon throws a curd at whoever stays up on his cards, and leaves the others alone', () => {
    const thrown = (fly: number): number => {
      const w = at(STEP.surface, 3);
      w.missiles = [];
      w.heroes[0]!.fly = fly;
      let n = 0;
      for (w.run.tick = 1; w.run.tick < SWAT.every * 2 + 2; w.run.tick++) {
        swat(w);
        n = w.missiles.length;
      }
      return n;
    };
    expect(thrown(1)).toBe(2);
    expect(thrown(0)).toBe(0);
  });
});
