import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { FOE, HERO, MODE, type Hero } from '../src/sim/state';
import { BTN, KITCHEN, world } from './helpers';

const { left: L, right: R, up: U, down: D, jump: J, smash: S, shoot: B } = BTN;
/** One little trick, played over and over: buttons and how long. */
type Loop = readonly (readonly [number, number])[];
const tap = (bits: number, n = 1): Loop =>
  Array.from(
    { length: n },
    () =>
      [
        [bits, 3],
        [0, 3],
      ] as const,
  ).flat();
const charge = (bits: number, n: number): Loop => [
  [bits, n],
  [bits & ~B, 2],
];
export const LOOPS: Readonly<Record<string, Loop>> = {
  'hold Smash': [[S, 60]],
  'tap Smash': tap(S),
  'hold Shoot': [[B, 60]],
  'tap Shoot': tap(B),
  'low Smash': [[D | S, 60]],
  'low Shoot': [[D | B, 4], [D, 4]],
  'Shoot up': [[U | B, 4], [U, 4]],
  'half a charge': charge(B, 26),
  'a full charge': charge(B, 53),
  'a high charge': charge(U | B, 53),
  'Shoot and Smash': [[B, 3], [0, 4], [S, 12]],
  'jump, Smash': [[J, 9], [S, 4], [0, 12]],
  'jump, wait, Smash': [[J, 14], [0, 10], [S, 4], [0, 14]],
  'short hop, Smash': [[J, 3], [S, 4], [0, 8]],
  'jump, Smash forever': [[J, 6], [S, 3], [0, 3]],
  'double jump, Smash': [[J, 6], [0, 4], [J, 6], [S, 4], [0, 14]],
  'dive, hop, dive': [[J, 8], [S, 3], [0, 14], [J, 4], [S, 3], [0, 14]],
  'three jumps and down': [[J, 5], [0, 4], [J, 5], [0, 4], [J, 5], [S, 4], [0, 20]],
  'fly and Shoot': [[J, 40], [B, 60]],
  'fly, Smash, fly, Smash': [[J, 34], [S, 3], [0, 18]],
  'jump on the spot': [[J, 8], [0, 6]],
  'double jump on the spot': [[J, 5], [0, 4], [J, 5], [0, 8]],
}; // prettier-ignore

/** Damage in twenty seconds on somebody who neither moves nor falls. He turns to it like a player would. */
export function harm(kind: number, foe: number, loop: Loop, gap: number): number {
  const w = world(KITCHEN, [kind], 5);
  w.foes = [];
  w.safeMode = true;
  const h = w.heroes[0] as Hero;
  h.x = 300;
  const f = spawnFoe(w, foe, h.x + gap, FLOOR);
  const at = f.x;
  let sum = 0;
  let n = 0;
  let left = 0;
  for (let i = 0; i < 1200; i++) {
    if (left <= 0) left = loop[n++ % loop.length]![1];
    left--;
    const bits = loop[(n - 1) % loop.length]![0];
    Object.assign(f, {
      hp: 9999,
      max: 9999,
      x: at,
      y: FLOOR,
      vx: 0,
      vy: 0,
      mode: foe === FOE.crop || foe === FOE.washer ? MODE.dazed : MODE.calm,
      rest: 999,
      mark: 0,
      burn: 0,
      tag: 0,
      t: 1,
      bounces: 0,
    });
    Object.assign(h, { gas: 0, special: 0 });
    const dx = at - h.x;
    const walk = Math.abs(dx) > gap + 14 || dx * h.face < 0 ? (dx > 0 ? R : L) : 0;
    w.step([bits | walk, 0, 0, 0]);
    w.missiles = [];
    w.zones = [];
    sum += 9999 - f.hp;
  }
  return sum;
}

const NAMES = ['JARL', 'SPIDER', 'INK', 'COACH'] as const;
const FOES = {
  dummy: FOE.dummy,
  cheese: FOE.cheese,
  washer: FOE.washer,
  crop: FOE.crop,
  hog: FOE.hog,
  champ: FOE.champ,
  coo: FOE.coo,
  moon: FOE.moon,
} as const;

/** What he does when he simply fights: the better of his combo up close and his shots from where he likes to stand. Crop and washer are wide open, or it would only measure their shells. */
const normal = (kind: number, foe: number): number =>
  Math.max(
    harm(kind, foe, LOOPS['hold Smash']!, 34),
    harm(kind, foe, LOOPS[kind === HERO.ink ? 'a full charge' : 'tap Shoot']!, kind === HERO.jarl ? 34 : 90),
  );

describe('no trick is worth more than one and a half times a fair fight, played for twenty seconds', () => {
  for (const kind of [HERO.jarl, HERO.spider, HERO.ink, HERO.coach])
    it.each(Object.entries(FOES))(`${NAMES[kind]} against the %s`, (_, foe) => {
      const fair = normal(kind, foe);
      expect(fair).toBeGreaterThan(0);
      const worth = Object.entries(LOOPS).flatMap(([name, loop]) => [34, 90].map((gap) => [name, gap, harm(kind, foe, loop, gap) / fair] as const));
      const best = worth.reduce((a, b) => (b[2] > a[2] ? b : a));
      if (process.env.SHOW) console.warn(NAMES[kind], _, Math.round(fair), worth.sort((a, b) => b[2] - a[2]).slice(0, 5).map((x) => `${x[0]}@${x[1]} ${x[2].toFixed(2)}`).join(' | '));
      expect(best[2], `${best[0]} from ${best[1]}`).toBeLessThanOrEqual(1.5);
    });
}); // prettier-ignore
