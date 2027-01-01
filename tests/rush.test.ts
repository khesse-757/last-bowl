import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { FIRST_SCENE, RUSH } from '../src/sim/scenes/rooms';
import { CHAIN_LIVES, fallsOf, OVER, payOf, ROOF, RUSH_TIME, SPOTS } from '../src/sim/scenes/rush';
import { ACT, FOE, MODE, PHASE } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { world } from './helpers';

const room = (crew: number[] = [0], seed = 3): World => world(FIRST_SCENE + RUSH - 1, crew, seed);
const idle = (w: World, steps: number, bits = 0): string[] => {
  const seen: string[] = [];
  for (let n = 0; n < steps; n++) {
    w.step([bits, 0, 0, 0] as Inputs);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
};
const lanterns = (w: World) => w.foes.filter((f) => f.kind === FOE.lantern && f.mode !== MODE.dying);

describe('Rooftop Rush', () => {
  it('the clock only ever goes down, whatever anybody does', () => {
    const w = room();
    const me = w.heroes[0]!;
    for (let n = 0; n < 600; n++) {
      const before = w.run.b;
      const f = lanterns(w)[0];
      if (f) Object.assign(me, { x: f.x, y: f.y, vy: 0 });
      w.step([0, 0, 0, 0]);
      expect(w.run.b).toBe(before - 1);
    }
    expect(w.run.c).toBeGreaterThan(3);
    expect(w.run.b).toBe(RUSH_TIME - 600);
  });

  it.each([0, 1, 2, 3])('hero %i gets nothing for shooting at them from a roof', (kind) => {
    const w = room([kind]);
    const me = w.heroes[0]!;
    for (let n = 0; n < 400; n++) {
      w.zones.forEach((z) => z.owner === ROOF && z.w > 0 && (z.hp = 0));
      for (const f of lanterns(w)) Object.assign(f, { tag: 1, t: 50 });
      Object.assign(me, { x: 150, ammo: 9, gas: 100, heat: 0 });
      w.step([(n % 12 < 6 ? BTN.shoot : 0) | BTN.right, 0, 0, 0] as Inputs);
    }
    expect(w.run.d).toBe(0);
  });

  it('a roof gives way under whoever stays on it, and comes back', () => {
    const w = room();
    const roof = w.zones.find((z) => z.owner === ROOF && Math.abs(z.x - w.heroes[0]!.x) < 50)!;
    expect(idle(w, 170)).toContain('crumbled');
    expect(roof.w).toBeLessThan(0);
    idle(w, 200);
    expect(roof.w).toBeGreaterThan(0);
  });

  it('hanging on the edge of one is no way out either', () => {
    const w = room();
    const roof = w.zones.find((z) => z.owner === ROOF)!;
    const me = w.heroes[0]!;
    Object.assign(me, { act: ACT.ledge, t: 0, ledgeY: roof.y, x: roof.x + roof.h / 2 + 8, y: roof.y + 44, grounded: 0 });
    for (let n = 0; n < 170 && !w.run.mark; n++) w.step([0, 0, 0, 0]);
    idle(w, 60);
    expect(w.run.mark).toBe(1);
  });

  it('three falls and it is over. A friend brings one more', () => {
    const w = room();
    expect([fallsOf(w), fallsOf(room([0, 1]))]).toEqual([3, 4]);
    let falls = 0;
    for (let n = 0; n < 2000 && !w.run.part; n++) {
      w.step([0, 0, 0, 0]);
      falls += w.events.filter((e) => e.type === 'tumble').length;
    }
    expect([falls, w.run.part]).toEqual([3, OVER.fell]);
    idle(w, 200);
    expect(w.run.phase).toBe(PHASE.done);
  });

  it('a chain pays more every time, and a break ends it', () => {
    const w = room();
    const me = w.heroes[0]!;
    const f = lanterns(w)[0]!;
    Object.assign(me, { x: f.x, y: f.y, vy: 0 });
    idle(w, 1);
    expect([w.run.a, w.run.d]).toEqual([1, payOf(1)]);
    w.foes = [];
    for (let n = 0; n < CHAIN_LIVES; n++) {
      Object.assign(me, { x: 30, y: 60, vy: 0 });
      w.foes = [];
      idle(w, 1);
    }
    expect(w.run.a).toBe(0);
    expect(payOf(4)).toBeGreaterThan(payOf(3));
  });

  it('no lantern hangs where a clock or a thumb is', () => {
    for (const s of SPOTS) {
      expect(s.y).toBeGreaterThanOrEqual(96);
      expect(s.y).toBeLessThan(175);
    }
  });

  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])('robots %j find their way, and the run always ends on time', (crew) => {
    const w = room(crew);
    w.run.robots = 15;
    const bots = crew.map((_, i) => new Bot(i, 5 + i));
    let falls = 0;
    while (!w.run.part && w.run.tick < RUSH_TIME * 2) {
      w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
      falls += w.events.filter((e) => e.type === 'tumble').length;
    }
    if (process.env.SHOW) console.warn(crew.join(), 'score', w.run.d, 'chain', w.run.c, 'falls', falls);
    expect(w.run.part).toBe(OVER.time);
    expect(w.run.d).toBeGreaterThan(500);
  });
});
