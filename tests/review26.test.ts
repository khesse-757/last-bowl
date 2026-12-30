import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { hitFoe } from '../src/sim/combat';
import { moodOf, MOOD } from '../src/sim/danger';
import { startScene } from '../src/sim/scenes';
import { hatchOf } from '../src/sim/scenes/kitchen';
import { ESCAPE_PLATFORMS, FIXTURES, floorY, ROOF } from '../src/sim/scenes/escapeMap';
import { inBubble } from '../src/sim/scenes/escapeParts';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { pack, unpack } from '../src/sim/snapshot';
import { ACT, FOE, HERO, MISSILE, MODE, PICKUP } from '../src/sim/state';
import { FLOOR } from '../src/sim/rooms';
import { BTN, KITCHEN, STREET, world } from './helpers';

const idle = [0, 0, 0, 0] as const;

/** What the reviewer found in Gate 2.6, second pass. */
describe('the second review', () => {
  it('keeps the Crop Duster above the roof through every trick', () => {
    const w = world(FIRST_SCENE + 2, [HERO.jarl]);
    startScene(w, 3);
    w.safeMode = true;
    let lowest = 0;
    for (let i = 0; i < 60 * 45; i++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 60 });
      w.step([...idle]);
      const f = w.foes.find((o) => o.kind === FOE.crop);
      if (f && f.mode !== MODE.dying) lowest = Math.max(lowest, f.y - ROOF);
    }
    expect(lowest).toBeLessThan(4);
  });

  it('puts a friend at the same screen in a bubble before the picture loses him', () => {
    const w = world(FIRST_SCENE + 2, [HERO.jarl, HERO.ink]);
    startScene(w, 0);
    w.run.people = 3;
    Object.assign(w.heroes[1]!, { x: 245, y: floorY(4), grounded: 1, safe: 200 });
    w.run.a = w.heroes[0]!.y + 200;
    w.step([...idle]);
    expect(inBubble(w, 0)).toBe(true);
  });

  it('drops swirls on the street, from everybody', () => {
    const w = world(STREET, [HERO.jarl]);
    const f = spawnFoe(w, FOE.sock, 600, FLOOR);
    hitFoe(w, f, { damage: 999, dir: 1, who: 0, from: 'melee', push: 0, lift: 0, stunMs: 0 });
    // one that counts for two, so a busy street still fits in a small snapshot
    expect(w.pickups.filter((p) => p.kind === PICKUP.swirl).map((p) => p.sub)).toEqual([1]);
  });

  it('remembers a long Dishwasher fight and a falling hammer in a snapshot', () => {
    const w = world(KITCHEN, [HERO.jarl]);
    const f = spawnFoe(w, FOE.washer, 600, FLOOR);
    let most = 0;
    for (let i = 0; i < 60 * 150; i++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 60 });
      f.hp = f.max;
      w.step([...idle]);
      most = Math.max(most, f.tag);
    }
    expect(most).toBeGreaterThan(200);
    expect(most).toBeLessThan(256);
    // JARL falls a whole number of pixels, so it fits in a byte too
    Object.assign(w.heroes[0]!, { y: 60, grounded: 0, vy: 1 });
    w.step([BTN.down | BTN.smash, 0, 0, 0]);
    let fell = 0;
    for (let i = 0; i < 40; i++) {
      w.step([...idle]);
      expect(Number.isInteger(w.heroes[0]!.charge)).toBe(true);
      fell = Math.max(fell, w.heroes[0]!.charge);
    }
    expect(fell).toBeGreaterThan(20);
    const copy = world(KITCHEN, [HERO.jarl]);
    unpack(copy, pack(w));
    expect(copy.foes.find((o) => o.kind === FOE.washer)?.tag).toBe(f.tag);
  });

  it('shakes the kitchen hatch for at least 450 ms before every plate', () => {
    const w = world(FIRST_SCENE + 1, [HERO.jarl]);
    startScene(w, 1);
    w.safeMode = true;
    w.run.a = 3;
    let shaking = 0;
    let plates = 0;
    for (let i = 0; i < 900; i++) {
      Object.assign(w.heroes[0]!, { x: 800, hp: 100, safe: 60, act: ACT.free });
      w.foes = w.foes.filter((f) => f.kind >= FOE.lever);
      const before = w.missiles.length;
      if (hatchOf(w) === 'peek') shaking++;
      w.step([...idle]);
      if (w.missiles.length > before && w.missiles.some((m) => m.kind === MISSILE.plate)) {
        plates++;
        expect((shaking / 60) * 1000).toBeGreaterThanOrEqual(450);
      }
      if (!hatchOf(w)) shaking = 0;
    }
    expect(plates).toBeGreaterThan(1);
  });

  it('shows flies in red only when they mean it', () => {
    const w = world(KITCHEN, [HERO.jarl]);
    const f = spawnFoe(w, FOE.flies, 600, 150);
    f.mode = MODE.calm;
    expect(moodOf(f)).toBe(MOOD.calm);
    f.mode = MODE.warn;
    expect(moodOf(f)).toBe(MOOD.danger);
  });

  it('has no crumbling ledge that lies on a solid one', () => {
    for (const c of FIXTURES)
      if (c.is === 'crumble')
        expect(
          ESCAPE_PLATFORMS.some((p) => p.y === floorY(c.n) && c.x + c.w / 2 > p.x && c.x - c.w / 2 < p.x + p.w),
          `${c.n}`,
        ).toBe(false);
  });
});
