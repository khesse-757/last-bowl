import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { hitFoe } from '../src/sim/combat';
import type { Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { FIGHTS, KNOWS, LONG, STEP } from '../src/sim/scenes/finale';
import { theMoon } from '../src/sim/scenes/moon';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { MODE, PHASE } from '../src/sim/state';
import { BTN, hold, world } from './helpers';

const finale = (part: number = STEP.becomes, crew = [0]) => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  startScene(w, part);
  return w;
};

describe('the end of the stage', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])(
    'crew %j sees every shape of it, in order, and everybody who comes to help',
    (crew) => {
      const w = finale(STEP.becomes, crew);
      const bots = crew.map((_, i) => new Bot(i, 5 + i));
      const seen: number[] = [];
      const cheers = new Set<number>();
      for (let n = 0; n < 60 * 400 && w.run.phase !== PHASE.done; n++) {
        w.run.bowls = 6;
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
        if (seen.at(-1) !== w.run.part) seen.push(w.run.part);
        for (const e of w.events) if (e.type === 'cheer' && w.run.part === STEP.street) cheers.add(e.n);
      }
      // whoever loses a life in a fight starts that fight again, so a step may come twice, but none is left out
      expect([...new Set(seen)]).toEqual(Object.values(STEP));
      expect([...cheers].sort()).toEqual([1, 2, 3]);
      expect(w.run.phase).toBe(PHASE.done);
    },
    30000,
  );

  it.each(FIGHTS.map((f) => [f]))('fight %i is a checkpoint', (part) => {
    const w = finale(part);
    hold(w, 0, 3);
    expect(w.run.mark).toBe(part);
  });

  it('can only be tapped through by somebody who has seen it', () => {
    for (const knows of [false, true]) {
      const w = finale();
      if (knows) w.run.firsts |= 1 << KNOWS;
      hold(w, 0, 40);
      hold(w, BTN.smash, 3);
      expect(w.run.part, String(knows)).toBe(knows ? STEP.wheel : STEP.becomes);
      hold(w, 0, LONG.becomes);
      expect(w.run.part).toBeGreaterThanOrEqual(STEP.wheel);
    }
  });

  it('only one last fart ends it', () => {
    const w = finale(STEP.climb);
    w.run.part = STEP.last;
    const f = theMoon(w)!;
    f.mode = MODE.dazed;
    const { hp } = f;
    hitFoe(w, f, { damage: 9999, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    expect(f.hp).toBe(hp);
  });
});
