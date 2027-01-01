import { describe, expect, it } from 'vitest';
import { SHOVE } from '../src/sim/breakout';
import { hitFoe } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { FOE, MODE, type Foe } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { KITCHEN, world } from './helpers';

/** A cheese in the right corner, and the whole crew on him with everything they have. */
function corner(crew: number[]): { w: World; f: Foe; frozen: number; out: number; furthest: number } {
  const w = world(KITCHEN, crew, 3);
  w.foes = [];
  const wall = w.room.width;
  const f = Object.assign(spawnFoe(w, FOE.cheese, wall - 30, FLOOR), { hp: 90000, max: 90000, mode: MODE.calm, rest: 9999 });
  let [frozen, out, furthest] = [0, 0, 0];
  for (let n = 0; n < 600; n++) {
    f.rest = 9999;
    crew.forEach((_, i) => {
      const h = w.heroes[i]!;
      if (!f.shove) Object.assign(h, { x: f.x - 30 - i * 6, y: FLOOR });
      if (n % 14 === i * 3)
        hitFoe(w, f, { damage: 10, dir: 1, push: 200, lift: 0, stunMs: 0, who: i, from: i % 2 ? 'shot' : 'melee', freezeMs: 90 });
    });
    w.step([0, 0, 0, 0]);
    if (f.freeze > 0) frozen++;
    out += w.events.filter((e) => e.type === 'getsout').length;
    furthest = Math.max(furthest, wall - f.x);
  }
  return { w, f, frozen: frozen / 600, out, furthest };
}

describe('a crew around a boss', () => {
  it('cannot hold him still, and he jumps out of the corner', () => {
    const { frozen, out, furthest, f } = corner([0, 1, 2, 3]);
    expect(frozen).toBeLessThan(0.15);
    expect(out).toBeGreaterThan(0);
    expect(furthest).toBeGreaterThan(SHOVE.leap * 0.8);
    expect(f.x).toBeGreaterThan(0);
    expect(f.y).toBe(FLOOR);
  });

  it('alone everything is as it was: he stops at every hit and never throws anybody off', () => {
    const { frozen, out, f } = corner([0]);
    expect(frozen).toBeGreaterThan(0.25);
    expect(out).toBe(0);
    expect([f.press, f.poise, f.shove]).toEqual([0, 0, 0]);
  });

  it('a shove moves everybody close by and hurts nobody', () => {
    const w = world(KITCHEN, [0, 1], 3);
    w.foes = [];
    const f = Object.assign(spawnFoe(w, FOE.cheese, 300, FLOOR), { mode: MODE.calm, rest: 9999, press: SHOVE.full });
    Object.assign(w.heroes[0]!, { x: 270, y: FLOOR });
    Object.assign(w.heroes[1]!, { x: 330, y: FLOOR });
    const hp = w.heroes.map((h) => h.hp);
    for (let n = 0; n < SHOVE.brace + 12; n++) w.step([0, 0, 0, 0]);
    expect(f.shove).toBeGreaterThan(SHOVE.brace);
    expect(w.heroes[0]!.x).toBeLessThan(250);
    expect(w.heroes[1]!.x).toBeGreaterThan(350);
    expect(w.heroes.map((h) => h.hp)).toEqual(hp);
  });
});
