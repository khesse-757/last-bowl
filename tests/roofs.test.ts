import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { hitFoe } from '../src/sim/combat';
import type { Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { GAP, HERS, theCoo } from '../src/sim/scenes/bigCoo';
import { things } from '../src/sim/scenes/kit';
import { BELLS, CAGE, PLATE, ROOFS_PART } from '../src/sim/scenes/rooftops';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, MODE, PHASE, ZONE } from '../src/sim/state';
import { hold, world } from './helpers';

const roofs = (crew = [0], part = 0) => {
  const w = world(FIRST_SCENE + 3, crew, 5);
  startScene(w, part);
  return w;
};
const HIT = { damage: 20, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' } as const;

describe('the rooftops', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])(
    'crew %j rings four bells, crosses the sign and puts Big Coo to bed',
    (crew) => {
      const w = roofs(crew);
      const bots = crew.map((_, i) => new Bot(i, 5 + i));
      const parts: number[] = [];
      const rung: number[] = [];
      let slept = false;
      for (let n = 0; n < 60 * 300 && w.run.phase !== PHASE.done; n++) {
        w.run.bowls = 6;
        const before = things(w, FOE.lever).map((f) => f.tag);
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
        if (!w.run.part || w.run.part === ROOFS_PART.falls) {
          const left = things(w, FOE.lever).map((f) => f.tag);
          rung.push(...before.filter((t) => !left.includes(t)));
        }
        if (parts.at(-1) !== w.run.part) parts.push(w.run.part);
        slept ||= w.run.part === ROOFS_PART.sits && Math.abs((theCoo(w)?.x ?? 0) - HERS.x) < 6;
      }
      // four people split up, one person has to go in order, and SPIDER can ring one from very far away
      expect(crew.length > 1 || crew[0] === 1 ? rung.sort() : rung).toEqual(BELLS.map((b) => b.opens));
      expect(parts).toEqual(Object.values(ROOFS_PART));
      expect(slept).toBe(true);
      // she is still there when everybody leaves
      expect(theCoo(w)).toBeDefined();
    },
    30000,
  );

  it('alternates between the high and the low road, so nobody covers the same ground twice', () => {
    BELLS.slice(1).forEach((b, n) => expect(b.y > 200).toBe(BELLS[n]!.y < 200));
    BELLS.slice(1).forEach((b, n) => expect(b.x).toBeGreaterThan(BELLS[n]!.x));
  });

  it('nobody gets past the sign while it stands', () => {
    const w = roofs();
    w.heroes[0]!.x = GAP.to;
    hold(w, 0, 2);
    expect(w.heroes[0]!.x).toBeLessThan(GAP.from);
  });

  it('with three or more, somebody has to hold the last cage open', () => {
    const cage = (n: number) => {
      const w = roofs(Array.from({ length: n }, (_, i) => i));
      return { w, door: () => w.zones.find((z) => z.kind === ZONE.solid && z.owner === CAGE.owner) };
    };
    expect(cage(2).door()).toBeUndefined();
    const { w, door } = cage(3);
    const { h } = door()!;
    Object.assign(w.heroes[0]!, { ...PLATE, vy: 0 });
    hold(w, 0, 60);
    expect(door()!.h).toBeLessThan(h / 2);
    w.heroes[0]!.x = 300;
    hold(w, 0, 200);
    expect(door()!.h).toBe(h);
  });

  it('a bell in her ear makes her dizzy, and a bell far away does not', () => {
    for (const near of [true, false]) {
      const w = roofs([0], ROOFS_PART.fight);
      hold(w, 0, 3);
      const f = theCoo(w)!;
      Object.assign(f, { x: HERS.x + (near ? 60 : 250), mode: MODE.calm, rest: 99 });
      hitFoe(w, things(w, FOE.lever)[0]!, HIT);
      expect(f.mode === MODE.dazed, String(near)).toBe(near);
    }
  });
});
