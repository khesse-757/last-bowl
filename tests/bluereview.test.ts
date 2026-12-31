import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { lifted, piecesOf } from '../src/sim/scenes/ascent';
import { gunsOf } from '../src/sim/scenes/blue/guns';
import { clampsOf } from '../src/sim/scenes/blue/inside';
import { pits, surfaceStart } from '../src/sim/scenes/blue/surface';
import { guestsOf } from '../src/sim/scenes/blue/regulars';
import { STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ZONE, type Foe } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BLUE_LINES } from '../src/ui/blueLines';
import { folded } from '../src/ui/moonTalk';
import { textWidth } from '../src/ui/text';
import { world } from './helpers';

const at = (part: number, crew = [3], spice = 1): World => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  w.run.spice = spice;
  startScene(w, part);
  return w;
};
const steps = (w: World, n: number): void => {
  for (let i = 0; i < n; i++) w.step([0, 0, 0, 0]);
};
const blow = (w: World, f: Foe, from: 'beam' | 'melee' = 'beam'): void =>
  hitFoe(w, f, { damage: 9999, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from });

describe('the moon run', () => {
  it.each([0, 1, 2])('spice %i leaves enough ground between two craters', (spice) => {
    const w = at(STEP.surface, [0], spice);
    w.safeMode = true;
    let least = 999;
    for (let n = 0; n < 1700; n++) {
      steps(w, 1);
      const holes = pits(w).sort((a, b) => a.x - b.x);
      for (let i = 1; i < holes.length; i++) least = Math.min(least, holes[i]!.x - holes[i]!.w / 2 - holes[i - 1]!.x - holes[i - 1]!.w / 2);
    }
    expect(least).toBeGreaterThan(85);
    expect(least).toBeLessThan(999);
  });
  it('a gun on the ground shoots past where the crew stands', () => {
    const w = at(STEP.surface, [0]);
    w.safeMode = true;
    const seen = new Set<number>();
    for (let n = 0; n < 1700; n++) {
      steps(w, 1);
      for (const z of w.zones) if (z.kind === ZONE.beam && z.t >= 108) seen.add(Math.round(z.x));
    }
    expect(Math.min(...seen)).toBeGreaterThan(420);
  });
  it('nobody lands up there with nothing left', () => {
    const w = at(STEP.climb, [0, 1]);
    w.heroes[1]!.hp = 0;
    surfaceStart(w);
    expect(w.heroes[1]!.hp).toBeGreaterThanOrEqual(60);
  });
});

describe('fair is fair', () => {
  it('Big Coo never puts anybody on a plank that is upside down', () => {
    const w = at(STEP.climb, [0]);
    const z = piecesOf(w).find((o) => o.hp === 3)!;
    Object.assign(z, { w: -92, h: 8 + 110 });
    w.run.a = z.y + 80;
    lifted(w, w.heroes[0]!);
    expect(w.heroes[0]!.y).toBe(z.y);
    expect(z.w).toBeGreaterThan(0);
    steps(w, 40);
    expect(w.heroes[0]!.grounded).toBe(1);
  });
  it('the two guns that broke are the two that stay broken', () => {
    const w = at(STEP.siege, [0]);
    w.safeMode = true;
    for (const tag of [2, 3]) {
      blow(
        w,
        gunsOf(w).find((f) => f.tag === tag)!,
      );
      steps(w, 60);
    }
    tryAgain(w);
    expect(gunsOf(w).map((f) => f.tag)).toEqual([1, 4]);
  });
  it('cleared mold stays away, and nobody comes in twice', () => {
    const w = at(STEP.deeper, [0, 1]);
    w.safeMode = true;
    const big = (): number => w.zones.filter((z) => z.kind === ZONE.mold && z.hp === 9).length;
    expect(big()).toBe(1);
    w.zones = w.zones.filter((z) => z.kind !== ZONE.mold && z.kind !== ZONE.guest);
    blow(
      w,
      clampsOf(w).find((f) => f.tag === 3)!,
      'melee',
    );
    steps(w, 5);
    expect(clampsOf(w).map((f) => f.tag)).toEqual([2]);
    expect(big()).toBe(0);
    expect(guestsOf(w)).toHaveLength(0);
  });
  it('a robot does not take the last fart away from you', () => {
    const w = at(STEP.last, [0, 1]);
    w.run.robots = 2;
    const robot = [0, 32, 0, 0] as const;
    for (let n = 0; n < 400; n++) w.step([...robot]);
    expect(w.run.a).toBe(0);
    for (let n = 0; n < 900; n++) w.step([...robot]);
    expect(w.run.a).toBeGreaterThan(0);
  });
});

it('every line of the moon fits between two thumbs, and no word gets lost', () => {
  const room = 584 * 0.4 - 14;
  for (const line of BLUE_LINES) {
    const two = folded(line, room);
    expect(two.join(' ')).toBe(line);
    for (const l of two) expect(textWidth(l, 1)).toBeLessThanOrEqual(room);
  }
});
