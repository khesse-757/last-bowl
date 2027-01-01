import { expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { OWN } from '../src/sim/scenes/blue/plan';
import { STEP } from '../src/sim/scenes/finale';
import { zonesOf } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, PHASE, ZONE } from '../src/sim/state';
import { hold, world } from './helpers';

it.each([0, 1, 2, 3])('hero %i: the second half inside the moon takes a robot a minute at most', (kind) => {
  for (let seed = 1; seed <= 20; seed++) {
    const w = world(FIRST_SCENE + 7, [kind], seed);
    startScene(w, STEP.inside);
    hold(w, 0, (seed * 23) % 500);
    const bot = new Bot(0, seed + 101);
    let n = 0;
    for (let all = 0; all < 60 * 200 && w.run.part < STEP.stand; all++) {
      w.step([bot.think(w), 0, 0, 0]);
      if (w.run.part === STEP.deeper) n++;
      if (w.run.phase === PHASE.over) tryAgain(w);
    }
    expect(w.run.part).toBe(STEP.stand);
    expect(n / 60, `seed ${seed}`).toBeLessThanOrEqual(60);
  }
});

it('the Champ takes along whoever stands there, and comes back for whoever missed him', () => {
  const w = world(FIRST_SCENE + 7, [0], 3);
  startScene(w, STEP.deeper);
  w.foes = w.foes.filter((f) => f.kind === FOE.clamp && f.tag === 3);
  const h = w.heroes[0]!;
  w.safeMode = true;
  const bar = () => zonesOf(w, ZONE.plat, OWN.chin)[0];
  w.zones.push({ id: w.id(), kind: ZONE.plat, owner: OWN.chin, x: 470, y: 232, w: 116, h: 10, t: 0, life: 60000, hp: 0 });
  const wait = (n: number, x: number) => {
    for (let i = 0; i < n; i++) {
      w.run.d = 999;
      if (h.grounded && h.y > 200) h.x = x;
      w.step([0, 0, 0, 0]);
    }
  };
  // nobody there: he waits
  wait(300, 200);
  expect(bar()!.y).toBeGreaterThan(228);
  // feet on the floor, right between his hands
  wait(140, 470);
  expect(bar()!.y).toBeLessThan(100);
  expect(h.y).toBeCloseTo(bar()!.y, 0);
});
