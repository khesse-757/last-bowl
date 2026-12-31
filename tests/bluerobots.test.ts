import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, MISSILE, PHASE } from '../src/sim/state';
import { world } from './helpers';

/** Steps until the siege is over. `fists` takes the woks and the curds away, so all that is left is hitting and shooting. */
function siege(kind: number, fists: boolean, limit: number): number {
  const w = world(FIRST_SCENE + 7, [kind], 7);
  startScene(w, STEP.siege);
  const bot = new Bot(0, 11 + kind);
  for (let n = 0; n < limit; n++) {
    if (fists) {
      w.foes = w.foes.filter((f) => f.kind !== FOE.wok);
      w.missiles = w.missiles.filter((m) => m.kind !== MISSILE.curd);
    }
    w.step([bot.think(w), 0, 0, 0]);
    if (w.run.phase === PHASE.over) tryAgain(w);
    if (w.run.part !== STEP.siege) return n;
  }
  return limit;
}

describe('its own weapons are the answer', () => {
  it.each([0, 1, 2, 3])('hero %i needs more than twice as long with fists alone', (kind) => {
    const back = siege(kind, false, 60 * 300);
    expect(back).toBeLessThan(60 * 240);
    expect(siege(kind, true, back * 2 + 60)).toBeGreaterThan(back * 2);
  });
});
