import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { newHero } from '../src/sim/hero';
import { BTN } from '../src/sim/input';
import { onRoad } from '../src/sim/openRoad';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, PHASE } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { STREET, world } from './helpers';

function street(kind: number): World {
  const w = world(STREET, [kind], 5);
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99, wave: 2, t: 0 });
  w.foes = [];
  Object.assign(w.heroes[0]!, newHero(kind, w.tune), { on: 1, x: 400, y: FLOOR, special: 100 });
  return w;
}
const step = (w: World, bits = 0) => w.step([bits, 0, 0, 0]);
const wall = (w: World, x: number) => Object.assign(spawnFoe(w, FOE.cologne, x, FLOOR), { hp: 2000, rest: 9999 });

describe('INK has a Special for the ground and one for the air', () => {
  it('Full Send when he stands, Open Road when he does not', () => {
    const w = street(2);
    step(w, BTN.special);
    expect(w.heroes[0]!.act).toBe(ACT.signature);
    expect(onRoad(w.heroes[0]!)).toBe(false);
    const up = street(2);
    for (let i = 0; i < 12; i++) step(up, BTN.jump);
    step(up, BTN.special);
    expect(onRoad(up.heroes[0]!)).toBe(true);
    expect(up.heroes[0]!.special).toBe(0);
  });

  it.each([0, 1, 3])('hero %i still has one', (kind) => {
    const w = street(kind);
    for (let i = 0; i < 12; i++) step(w, BTN.jump);
    step(w, BTN.special);
    expect(w.heroes[0]!.act).toBe(ACT.signature);
    expect(onRoad(w.heroes[0]!)).toBe(false);
  });

  it.each([4, 12, 30])('hits everybody on both sides once, and puts him back where he was, pressed %i steps after the jump', (n) => {
    const w = street(2);
    const foes = [wall(w, 200), wall(w, 450), wall(w, 700)];
    for (let i = 0; i < n; i++) step(w, BTN.jump);
    step(w, BTN.special);
    const h = w.heroes[0]!;
    const { hp, x } = h;
    let steps = 0;
    let finishes = 0;
    while (h.act === ACT.signature && steps++ < 400) {
      step(w);
      finishes += w.events.filter((e) => e.type === 'finish').length;
    }
    expect(steps).toBeLessThan(170);
    expect(finishes).toBe(1);
    for (const f of foes) expect(2000 - f.hp).toBeCloseTo(w.tune.sign.damage[2], 0);
    expect(h.hp).toBeGreaterThanOrEqual(hp);
    expect(Math.abs(h.x - x)).toBeLessThan(6);
    expect(h).toMatchObject({ act: ACT.free, grounded: 1, combo: 0 });
  });
});
