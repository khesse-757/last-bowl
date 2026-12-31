import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import type { Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { canSkip, FIGHTS, KNOWS, LONG, STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { PHASE } from '../src/sim/state';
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
      for (let n = 0; n < 60 * 700 && w.run.phase !== PHASE.done; n++) {
        w.run.bowls = 6;
        for (const h of w.heroes) if (h.on) h.hp = 100;
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
        if (seen.at(-1) !== w.run.part) seen.push(w.run.part);
        for (const e of w.events) if (e.type === 'cheer' && w.run.part > STEP.climb) cheers.add(e.n);
      }
      // whoever loses a life in a fight starts that fight again, so a step may come twice, but none is left out
      expect([...new Set(seen)]).toEqual(Object.values(STEP));
      expect([...cheers].sort()).toEqual([1, 2, 3, 4]);
      expect(w.run.phase).toBe(PHASE.done);
    },
    30000,
  );

  it.each(FIGHTS.map((f) => [f]))('fight %i is a checkpoint', (part) => {
    const w = finale(part);
    hold(w, 0, 3);
    expect(w.run.mark).toBe(part);
  });

  it('nobody mashes past the moon: only the Skip button skips, and only for somebody who has seen it', () => {
    for (const part of [STEP.becomes, STEP.over, STEP.rises, STEP.breath]) {
      const w = finale();
      w.run.firsts |= 1 << KNOWS;
      Object.assign(w.run, { part, partT: 0 });
      for (let t = 0; t < 120; t++) hold(w, t % 2 ? BTN.smash | BTN.jump : BTN.shoot | BTN.special | BTN.support, 1);
      expect(w.run.part).toBe(part);
      expect(canSkip(w)).toBe(true);
      w.run.firsts = 0;
      hold(w, BTN.skip, 3);
      expect(w.run.part).toBe(part);
      expect(canSkip(w)).toBe(false);
    }
  });

  it('can only be skipped by somebody who has seen it', () => {
    for (const knows of [false, true]) {
      const w = finale();
      if (knows) w.run.firsts |= 1 << KNOWS;
      hold(w, 0, 40);
      hold(w, BTN.skip, 3);
      expect(w.run.part, String(knows)).toBe(knows ? STEP.wheel : STEP.becomes);
      hold(w, 0, LONG.becomes);
      expect(w.run.part).toBeGreaterThanOrEqual(STEP.wheel);
    }
  });
});
