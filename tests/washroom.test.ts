import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { doorOpen, TRICK } from '../src/sim/enemies/washer';
import { startScene } from '../src/sim/scenes';
import { ARENA, SHELVES } from '../src/sim/scenes/rooms';
import { FLOOR, ROOMS } from '../src/sim/rooms';
import { ACT, FOE, HERO, MODE, type Hero } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, hold, world } from './helpers';

const room = (crew: number[] = [HERO.ink]) => {
  const w = world(
    ROOMS.findIndex((r) => r.scene === 2),
    crew,
  );
  startScene(w, 2);
  const h = w.heroes[0] as Hero;
  h.x = ARENA.from + 110;
  hold(w, 0, 3);
  const f = w.foes.find((o) => o.kind === FOE.washer)!;
  return { w, h, f };
};

/** Somebody who does nothing at all, at one place. Every hit, and every step he is dragged or dropped, ends a quiet spell. */
function quiet(w: World, h: Hero, x: number, y: number, steps: number): number {
  let longest = 0;
  let calm = 0;
  for (let n = 0; n < steps; n++) {
    const f = w.foes.find((o) => o.kind === FOE.washer)!;
    Object.assign(h, { x, y, vx: 0, vy: 0, grounded: 1, act: ACT.free, t: 0, hp: 100, safe: 0, freeze: 0, hurtT: 0 });
    f.hp = Math.max(f.hp, f.max * 0.8);
    w.step([0, 0, 0, 0]);
    const moved = Math.abs(h.x - x) > 0.5 || Math.abs(h.y - y) > 0.2;
    const hurt = w.events.some((e) => e.type === 'hurt' && e.who === 0);
    if (moved || hurt || f.mode === MODE.dazed) calm = 0;
    else longest = Math.max(longest, ++calm);
  }
  return longest;
}

describe('the room with the Dishwasher in it', () => {
  const floor = Array.from({ length: 16 }, (_, i) => [ARENA.from + 26 + i * 30, FLOOR] as const);
  const shelves = SHELVES.flatMap((s) => [-44, -20, 0, 20, 44].map((d) => [s.x + d, s.y] as const));
  it.each([...floor, ...shelves])('has no spot that is safe for more than three seconds: %i, %i', (x, y) => {
    const { w, h } = room();
    // the first warning may take its time
    quiet(w, h, x, y, 200);
    expect(quiet(w, h, x, y, 60 * 30)).toBeLessThanOrEqual(180);
  });

  it('pulls people off the shelves, and whoever ducks holds on', () => {
    for (const [bits, still] of [
      [0, false],
      [BTN.down, true],
    ] as const) {
      const { w, h, f } = room();
      Object.assign(h, { x: f.x - 200, y: FLOOR });
      hold(w, bits, 8);
      Object.assign(f, { mode: MODE.act, t: 0, bounces: TRICK.breath, face: -1 });
      const from = h.x;
      hold(w, bits, 50);
      if (still) expect(Math.abs(h.x - from)).toBeLessThan(2);
      else expect(h.x - from).toBeGreaterThan(60);
    }
  });

  it('chokes on a pot', () => {
    const { w, h, f } = room();
    const pot = w.foes.filter((o) => o.kind === FOE.pot).sort((a, b) => b.x - a.x)[0]!;
    h.x = pot.x - 24;
    Object.assign(f, { mode: MODE.act, t: 0, bounces: TRICK.breath, face: -1 });
    hitFoe(w, pot, { damage: 20, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    let n = 0;
    for (; f.mode !== MODE.dazed && n < 80; n++) hold(w, BTN.down, 1);
    expect(f.mode).toBe(MODE.dazed);
  });

  it('breaks free at half health, once, and ends up dizzy with its door open', () => {
    const { w, h, f } = room();
    f.hp = f.max * 0.45;
    let spun = 0;
    for (let n = 0; n < 1500 && f.mode !== MODE.dazed; n++) {
      Object.assign(h, { hp: 100, safe: 9 });
      hold(w, 0, 1);
      if (f.bounces === TRICK.spin && f.mode === MODE.act) spun++;
    }
    expect(spun).toBeGreaterThan(100);
    expect(f.mode).toBe(MODE.dazed);
    expect(doorOpen(f)).toBe(true);
    expect(f.signs).toBe(1);
  });

  it('is only tickled from far away, until its door is open', () => {
    const { w, f } = room();
    const takes = (from: 'shot' | 'melee') => {
      const before = f.hp;
      hitFoe(w, f, { damage: 20, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from });
      return before - f.hp;
    };
    const shut = takes('shot');
    expect(shut).toBeLessThan(2);
    expect(takes('melee')).toBeGreaterThan(shut * 5);
    f.mode = MODE.dazed;
    expect(takes('shot')).toBeGreaterThan(15);
  });
});
