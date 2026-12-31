import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { isBoss } from '../src/sim/combat';
import { deckOf, left, ORDER, right, rideOf } from '../src/sim/scenes/convoy';
import { HOG_AT } from '../src/sim/scenes/truck';
import { comingSoon, isLow } from '../src/sim/scenes/roadblocks';
import { startScene } from '../src/sim/scenes';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, FOE, MODE, PHASE, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const enter = (heroes: readonly number[], seed = 3) => new World(seed, FIRST_SCENE + 4, heroes, defaultTuning());
const FLIES: readonly number[] = [FOE.duster, FOE.flies];

/** Rides to the boss and counts who was thrown aboard and who really stood there. */
function ride(crew: readonly number[], seed: number) {
  const w = enter(crew, seed);
  const bots = crew.map((_, i) => new Bot(i, seed + i));
  const seen = new Map<number, boolean>();
  const met = new Set<number>();
  for (let n = 0; n < 6400 && w.run.phase === PHASE.fight && !(w.run.part === 2 && w.run.partT >= HOG_AT); n++) {
    for (const h of w.heroes) if (h.on && h.act !== ACT.down) h.hp = 100;
    w.run.bowls = 6;
    w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
    for (const f of w.foes) {
      if (f.kind >= FOE.lever || isBoss(f)) continue;
      if (!seen.has(f.id)) seen.set(f.id, false);
      const van = f.y === 200 && f.grounded;
      const aboard =
        f.grounded &&
        w.zones.some((z) => z.kind === ZONE.plat && z.owner >= 20 && Math.abs(z.y - f.y) < 2 && Math.abs(z.x - f.x) < z.w / 2 + 6);
      // a hero met him in the air: that is somebody's problem too. A concrete block is not a hero
      const near = f.burnBy > 0 || (f.hp < f.max && f.hp > -40 && w.heroes.some((h) => h.on && Math.abs(h.x - f.x) < 260));
      if (!aboard && !van && near && !seen.get(f.id)) met.add(f.id);
      if (aboard || van || near || FLIES.includes(f.kind)) seen.set(f.id, true);
    }
  }
  const all = [...seen.values()];
  return { w, thrown: all.length, landed: all.filter(Boolean).length, met: met.size };
}

describe('the convoy', () => {
  it.each([
    ['alone', [0]],
    ['alone', [3]],
    ['with four', [0, 1, 2, 3]],
  ] as const)('%s, nine in ten of them get aboard (%j)', (_, crew) => {
    const { w, thrown, landed, met } = ride(crew, 7);
    console.info(`boarders with ${crew.length}: ${landed} of ${thrown}, ${met} of them met in the air`);
    expect(w.run.part).toBe(2);
    expect(thrown).toBeGreaterThan(40);
    expect(landed / thrown).toBeGreaterThanOrEqual(0.9);
  });

  it('the one you stand on gives up, and whoever stays on it loses a bowl', () => {
    const w = enter([2]);
    const h = w.heroes[0] as Hero;
    const lives = w.run.bowls;
    let furthest = 0;
    for (let n = 0; n < 3100; n++) {
      w.foes = [];
      w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
      const bus = rideOf(w, ORDER[0]);
      if (bus) furthest = Math.min(furthest, bus.x - 500);
      w.step([0, 0, 0, 0]);
    }
    expect(w.run.part).toBe(1);
    expect(furthest).toBeLessThan(-300);
    expect(w.run.bowls).toBe(lives - 1);
    // and the next breath is on the right one
    expect(h.x).toBeGreaterThan(left(deckOf(w)));
    expect(h.x).toBeLessThan(right(deckOf(w)));
    expect(h.y).toBe(deckOf(w).y);
  });

  it('every obstacle is announced at least a second and a half before it gets here, at the right height', () => {
    const w = enter([0]);
    const told: number[] = [];
    let count = 0;
    const known = new Set<number>();
    for (let n = 0; n < 5600; n++) {
      w.foes = [];
      const h = w.heroes[0] as Hero;
      Object.assign(h, { hp: 100, x: deckOf(w).x, y: deckOf(w).y - 70, vy: 0, safe: 9 });
      w.step([0, 0, 0, 0]);
      for (const o of comingSoon(w)) if (o.left === 91) told.push(n);
      for (const z of w.zones) {
        if (z.kind !== ZONE.hazard || known.has(z.id) || z.x - z.w / 2 > deckOf(w).x) continue;
        known.add(z.id);
        count++;
        expect(n - told.shift()!).toBeGreaterThanOrEqual(90);
        expect(z.y < deckOf(w).y).toBe(!isLow(z.owner));
      }
    }
    expect(count).toBeGreaterThan(20);
  });

  it('obstacles flatten whoever does not duck, no matter whose side he is on', () => {
    const w = enter([0]);
    let hit = 0;
    for (let n = 0; n < 1000; n++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 9 });
      w.step([0, 0, 0, 0]);
      hit += w.events.filter((e) => e.type === 'clang').length;
    }
    expect(hit).toBeGreaterThan(2);
  });
});

describe('the Road Hog', () => {
  /** Straight to him, with somebody who only does what `play` says. */
  const meet = (bounces: number, play: (gap: number) => number, hero = 1) => {
    const w = enter([hero]);
    startScene(w, 2);
    for (let n = 0; n < HOG_AT + 200; n++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 9, x: 480, y: 188 });
      if (n === 0) Object.assign(w.run, { partT: HOG_AT - 1 });
      w.step([0, 0, 0, 0]);
      w.foes = w.foes.filter((f) => f.kind === FOE.hog);
    }
    const f = w.foes[0]!;
    const h = w.heroes[0] as Hero;
    Object.assign(h, { x: 480, y: 188, vy: 0, grounded: 1, safe: 0, hp: 100 });
    Object.assign(f, { mode: MODE.warn, t: 0, bounces, face: 1, tag: 0 });
    const modes = new Set<number>();
    for (let n = 0; n < 170; n++) {
      w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
      w.foes = [f];
      w.step([play((h.x - f.x) * f.face), 0, 0, 0]);
      modes.add(f.mode);
    }
    return { hp: h.hp, modes, f };
  };

  it('duck under the high lance, jump over the low one, and his plunger gets stuck', () => {
    for (const bounces of [0, 1]) {
      const right = meet(bounces, (gap) => (bounces ? (gap < 120 && gap > 0 ? BTN.jump : 0) : BTN.down));
      expect(right.hp, `lance ${bounces}`).toBeGreaterThanOrEqual(100);
      expect([...right.modes], `lance ${bounces}`).toContain(MODE.dazed);
      const wrong = meet(bounces, () => 0);
      expect(wrong.hp, `lance ${bounces}, standing`).toBeLessThan(100);
    }
  });
});
