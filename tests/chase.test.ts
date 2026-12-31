import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { flies, slide, TRAVEL } from '../src/render/passage';
import type { Inputs } from '../src/sim/input';
import { theStink } from '../src/sim/scenes/chase';
import { FIRST_SCENE, SCENE_ROOMS } from '../src/sim/scenes/rooms';
import { PHASE } from '../src/sim/state';
import { world } from './helpers';

describe('one villain, one prize', () => {
  it.each(SCENE_ROOMS.map((r) => r.scene!))('scene %i shows the Stink with the bowl', (scene) => {
    const w = world(FIRST_SCENE + scene - 1, [0, 1, 2, 3]);
    const bots = [0, 1, 2, 3].map((i) => new Bot(i, 7 + i));
    let seen = 0;
    for (let n = 0; n < 60 * 100 && w.run.phase === PHASE.fight; n++) {
      w.step(bots.map((b) => b.think(w)) as unknown as Inputs);
      const s = theStink(w);
      if (!s) continue;
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
      // on a picture that is 480 wide and stands around the crew
      const mid = w.heroes.reduce((a, h) => a + h.x, 0) / 4;
      if (Math.abs(s.x - mid) < 260) seen++;
    }
    // for two seconds at the very least
    expect(seen).toBeGreaterThan(120);
  });
});

describe('the way from one scene to the next', () => {
  const width = 480;
  it.each([2, 3, 4, 5, 6, 7, 8])('to scene %i, both pictures move without a jump, and the new one ends up exactly in place', (scene) => {
    let was = slide(0, scene, width);
    expect(Math.abs(was.old.x) + Math.abs(was.old.y)).toBe(0);
    for (let t = 1; t <= TRAVEL.steps; t++) {
      const now = slide(t, scene, width);
      expect(Math.hypot(now.now.x - was.now.x, now.now.y - was.now.y)).toBeLessThan(14);
      // the same distance between them all the way, so there is never a hole in the picture
      expect(now.now.x - now.old.x + now.now.y - now.old.y).toBe(scene === 5 ? 270 + TRAVEL.drop : width + TRAVEL.gap);
      was = now;
    }
    expect(Math.abs(was.now.x) + Math.abs(was.now.y)).toBe(0);
  });

  it('the Stink flies from where it was seen last to where it is seen next', () => {
    const [from, to] = [{ x: 100, y: 90 }, { x: 330, y: 140 }]; // prettier-ignore
    expect(flies(from, to, 0, width, 234)).toEqual(from);
    expect(flies(from, to, 1, width, 234)).toEqual(to);
    // nobody has seen it: it comes from the left and leaves on the right
    expect(flies(null, null, 0, width, 234).x).toBeLessThan(-100);
    expect(flies(null, null, 1, width, 234).x).toBeGreaterThan(width + 100);
  });
});
