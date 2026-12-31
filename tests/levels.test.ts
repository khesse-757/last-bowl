import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { startScene } from '../src/sim/scenes';
import { STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { PHASE } from '../src/sim/state';
import { LEVELS } from '../src/ui/sceneSelect';
import { world } from './helpers';

describe('level select', () => {
  it('has all eight scenes in order, then four ways into the last fight', () => {
    expect(LEVELS.filter((l) => !l.part).map((l) => l.scene)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(LEVELS.filter((l) => l.part).map((l) => l.part)).toEqual([STEP.siege, STEP.surface, STEP.inside, STEP.stand]);
  });

  it.each(LEVELS.filter((l) => l.part).map((l) => [l.title, l] as const))('%s can be started cold, and goes on from there', (_, level) => {
    const w = world(FIRST_SCENE + level.scene - 1, [0], 5);
    startScene(w, level.part);
    const bot = new Bot(0, 9);
    let n = 0;
    for (; n < 60 * 150 && w.run.part === level.part && w.run.phase !== PHASE.over; n++) w.step([bot.think(w), 0, 0, 0]);
    expect(w.run.part).toBeGreaterThan(level.part);
  });
});
