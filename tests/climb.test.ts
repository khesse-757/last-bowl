import { describe, expect, it } from 'vitest';
import { startScene } from '../src/sim/scenes';
import { ARM, armUp, LUNGE } from '../src/sim/scenes/escape';
import { ESCAPE_PLATFORMS, FIXTURES, FLOORS, floorY, GRATES, MOODS, ROOF } from '../src/sim/scenes/escapeMap';
import { BOARD, HOLDS, inBubble } from '../src/sim/scenes/escapeParts';
import { RATTLE } from '../src/sim/scenes/doors';
import { ACT, FOE, HERO, PHASE, ZONE, type EventType } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { BTN, world } from './helpers';

const ESCAPE = FIRST_SCENE + 2;
const climb = (part = 0, crew: number[] = [HERO.jarl]): World => {
  const w = world(ESCAPE, crew);
  startScene(w, part);
  return w;
};
const seen = (w: World, steps: number, type: EventType, bits = 0): number => {
  let n = 0;
  for (let i = 0; i < steps; i++) {
    w.step([bits, 0, 0, 0]);
    n += w.events.filter((e) => e.type === type).length;
  }
  return n;
};
/** Stands him somewhere with the Stink far below. */
const stand = (w: World, x: number, n: number, i = 0): void => {
  Object.assign(w.heroes[i]!, { x, y: floorY(n), vx: 0, vy: 0, grounded: 1, act: ACT.free });
};

describe('the fire escape', () => {
  it('is tested in the right room', () => expect(climb().room.scene).toBe(3));

  it('costs a bowl to touch the Stink, and it sinks back after', () => {
    const w = climb();
    const { bowls } = w.run;
    w.run.a = w.heroes[0]!.y - 4;
    w.heroes[0]!.safe = 0;
    w.step([0, 0, 0, 0]);
    expect(w.run.bowls).toBe(bowls - 1);
    expect(w.heroes[0]!.y).toBeLessThan(w.run.a - 60);
  });

  it('warns for at least 450 ms before an arm comes up', () => {
    expect((LUNGE.warn / 60) * 1000).toBeGreaterThanOrEqual(450);
    const w = climb();
    w.run.c = LUNGE.rest + LUNGE.warn;
    expect(armUp(w)).toBe(0);
    w.run.c += 12;
    expect(armUp(w)).toBe(ARM);
  });

  it('rattles for at least 450 ms before a shutter hits, and a shutter never takes a whole life', () => {
    expect((RATTLE / 60) * 1000).toBeGreaterThanOrEqual(450);
    const w = climb();
    expect(w.tune.scenes.shutter).toBeLessThanOrEqual(w.tune.hurt.most);
  });

  it('gives way under your feet, and comes back', () => {
    const w = climb();
    stand(w, 330, 9);
    w.step([0, 0, 0, 0]);
    const board = w.zones.find((z) => z.kind === ZONE.plat && z.owner === BOARD.crumble && z.y === floorY(9));
    expect(board).toBeDefined();
    stand(w, 330, 9);
    expect((HOLDS / 60) * 1000).toBeGreaterThanOrEqual(450);
    expect(seen(w, HOLDS + 4, 'crumbled')).toBe(1);
    expect(board!.w).toBeLessThan(0);
  });

  it('has room for the tallest of them under every nailed floor, and no way through but the crates', () => {
    for (const g of GRATES) {
      const w = climb(2);
      stand(w, 245 - 60, g.n - 1);
      w.run.a = floorY(g.n - 1) + 120;
      const h = w.heroes[0]!;
      for (let i = 0; i < 50; i++) w.step([i % 16 < 8 ? BTN.jump : 0, 0, 0, 0]);
      expect(h.y).toBeGreaterThan(floorY(g.n));
      for (let i = 0; i < 40; i++) w.step([0, 0, 0, 0]);
      expect(h.grounded).toBe(1);
      expect(h.y).toBe(floorY(g.n - 1));
    }
  });

  it('nobody ducks through the roof', () => {
    const w = climb(3);
    seen(w, 60, 'crouch', BTN.down);
    expect(w.heroes[0]!.y).toBe(ROOF);
  });

  it('brings a friend who falls far behind back in a bubble, without a bowl', () => {
    const w = climb(0, [HERO.jarl, HERO.ink]);
    const { bowls } = w.run;
    stand(w, 245, 9, 1);
    w.heroes[1]!.safe = 9999;
    w.run.a = w.heroes[0]!.y + 40;
    w.step([0, 0, 0, 0]);
    expect(inBubble(w, 0)).toBe(true);
    expect(w.run.bowls).toBe(bowls);
    expect(seen(w, 310, 'pop')).toBe(1);
    expect(w.heroes[0]!.act).toBe(ACT.free);
  });

  it('has two ways up in two places, one of them with a bowl in it', () => {
    const gold = FIXTURES.filter((f) => f.is === 'gold');
    expect(gold).toHaveLength(2);
    expect(gold.some((f) => f.is === 'gold' && f.bowl)).toBe(true);
  });

  it('starts again at every mood, with nothing below it', () => {
    for (const part of [1, 2, 3]) {
      const w = climb(part);
      w.step([0, 0, 0, 0]);
      expect(w.heroes[0]!.y).toBe(floorY(MOODS[part]!));
      expect(w.run.a).toBeGreaterThan(w.heroes[0]!.y + 90);
    }
    expect(MOODS[3]).toBe(FLOORS);
  });

  it('ends with the Crop Duster, and a way off the roof once it is down', () => {
    const w = climb(3);
    expect(seen(w, 60, 'bossin')).toBe(1);
    w.foes = w.foes.filter((f) => f.kind !== FOE.crop);
    seen(w, 2, 'hurt');
    expect(w.run.c).toBe(2);
    seen(w, 400, 'hurt', BTN.right);
    expect(w.run.phase).toBe(PHASE.done);
  });
});

describe('what is on the building', () => {
  it('has a floor under every window', () => {
    const loose = FIXTURES.filter((f) => f.is === 'door').filter(
      (f) => !ESCAPE_PLATFORMS.some((p) => p.y === floorY(f.n) && f.x >= p.x - 2 && f.x <= p.x + p.w + 2),
    );
    expect(loose.map((f) => [f.n, f.x])).toEqual([]);
  });
});
