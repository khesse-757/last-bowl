import { expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import type { Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { STEP } from '../src/sim/scenes/finale';
import { ROOMS } from '../src/sim/rooms';
import { ACT, PHASE } from '../src/sim/state';
import { covers, important, lineAt, livesAt, VEIL, type Screen } from '../src/ui/clear';
import { world } from './helpers';

/** Robots play every place with a boss. Whatever matters is never behind the lives, and never behind words. */
it.each([
  [2, 2],
  [4, 2],
  [5, 2],
  [6, 2],
  [8, 1],
  [8, STEP.siege],
  [8, STEP.climb],
  [8, STEP.surface],
  [8, STEP.inside],
  [8, STEP.deeper],
])('scene %i: no boss, no warning and no attack is ever hidden by the lives or by words', (scene, part) => {
  const crew = [0, 1, 2, 3];
  const w = world(
    ROOMS.findIndex((r) => r.scene === scene),
    crew,
  );
  startScene(w, part);
  const bots = crew.map((i) => new Bot(i, 5 + i));
  let [seen, moved] = [0, 0];
  for (let n = 0; n < 2400 && w.run.phase === PHASE.fight; n++) {
    for (const h of w.heroes) if (h.act !== ACT.down) h.hp = 100;
    w.run.bowls = 5;
    w.step([0, 1, 2, 3].map((i) => bots[i]!.think(w)) as unknown as Inputs);
    if (n % 3) continue;
    const all = important(w);
    seen += all.length;
    for (const width of [480, 584]) {
      const x = Math.max(0, Math.min(w.room.width - width, w.heroes[0]!.x - width / 2));
      const s: Screen = { width, x, y: part === STEP.climb ? Math.min(0, w.heroes[0]!.y - 170) : 0 };
      const lives = livesAt(w, s, width - 54, 0);
      if (lives.alpha < 1 || lives.small) moved++;
      if (covers(w, s, lives, all)) {
        expect(lives.alpha).toBeLessThanOrEqual(VEIL);
      }
      const line = lineAt(w, s, 200, 24, [74, 54, 108, 132, 236]);
      if (covers(w, s, { x: (width - 200) / 2, y: line.y, w: 200, h: 24 }, all)) expect(line.alpha).toBeLessThanOrEqual(VEIL);
    }
  }
  expect(seen).toBeGreaterThan(100);
  expect(moved).toBeGreaterThan(0);
});
