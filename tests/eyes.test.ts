import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { launch } from '../src/sim/missiles';
import { startScene } from '../src/sim/scenes';
import { fire } from '../src/sim/scenes/blue/beam';
import { eyesOf, isGold, isRed, isShut, LOWER } from '../src/sim/scenes/blue/eyes';
import { gunsOf } from '../src/sim/scenes/blue/guns';
import { clampsOf } from '../src/sim/scenes/blue/inside';
import { BACK, BEAM, EYE, LOOK, SLAM, TOLL } from '../src/sim/scenes/blue/plan';
import { puff, skyOf, slam } from '../src/sim/scenes/blue/weapons';
import { STEP } from '../src/sim/scenes/finale';
import { things } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, HERO, MISSILE, ZONE, type Foe, type SimEvent } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, world } from './helpers';

const { jarl, spider, ink, coach } = HERO;
const at = (part: number, crew = [3]): World => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  startScene(w, part);
  // nothing new comes, and no wok helps
  w.foes = w.foes.filter((f) => f.kind !== FOE.wok);
  return w;
};
const poke = (w: World, f: Foe, damage = 20, from: 'melee' | 'back' | 'punt' = 'melee'): void =>
  hitFoe(w, f, { damage, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from });
function run(w: World, n: number, bits: (t: number) => number = () => 0, each?: () => void): SimEvent[] {
  const seen: SimEvent[] = [];
  for (let t = 0; t < n; t++) {
    w.run.d = 9999;
    w.step([bits(t), 0, 0, 0]);
    each?.();
    seen.push(...w.events);
  }
  return seen;
}
/** The buttons that turn a beam, by hero, if you press them at the right time. */
const HOW: Record<number, { bits: (t: number) => number; how: number }> = {
  [jarl]: { bits: (t) => (t > BEAM.fires - 10 && t < BEAM.fires - 6 ? BTN.smash : 0), how: BACK.bat },
  [spider]: { bits: (t) => (t > 20 && t < BEAM.follows + 14 ? BTN.shoot : 0), how: BACK.punt },
  [ink]: { bits: (t) => (t < BEAM.follows + 14 ? BTN.shoot : t % 8 < 3 ? BTN.shoot : 0), how: BACK.push },
  [coach]: { bits: (t) => (t > BEAM.fires - 8 && t < BEAM.fires - 4 ? BTN.shoot : 0), how: BACK.card },
};
/** The beam of the second gun on somebody who stands still, or on whatever eye there is. */
function beam(kind: number, part: number, bits: (t: number) => number) {
  const w = at(part, [kind]);
  run(w, 20);
  const h = w.heroes[0]!;
  Object.assign(h, { x: 420, y: 234, vx: 0, vy: 0, grounded: 1, hp: 100, safe: 0, face: -1 });
  const gun = part === STEP.siege ? gunsOf(w)[1]! : clampsOf(w)[0]!;
  const full = gunsOf(w).concat(clampsOf(w)).reduce((n, f) => n + f.hp, 0); // prettier-ignore
  fire(w, part === STEP.siege ? gun : { x: 306, y: 74 }, part === STEP.siege ? gun.tag : 30);
  const seen = run(w, BEAM.out + 200, bits);
  const left = gunsOf(w).concat(clampsOf(w)).reduce((n, f) => n + f.hp, 0); // prettier-ignore
  return { w, seen, hp: h.hp, lost: (full - left) / gun.max };
}

describe('every hero turns a beam in his own way', () => {
  for (const part of [STEP.siege, STEP.inside])
    it.each([jarl, spider, ink, coach])(`hero %i, part ${part}: with good timing`, (kind) => {
      const { bits, how } = HOW[kind]!;
      const { seen, hp, lost } = beam(kind, part, bits);
      expect(seen.find((e) => e.type === 'turned')?.n).toBe(how);
      expect(seen.some((e) => e.type === 'dizzy')).toBe(true);
      expect(lost).toBeGreaterThan(TOLL.beam * 0.9);
      expect(hp).toBe(100);
    });
  it.each([jarl, spider, ink, coach])('hero %i: without any timing it burns', (kind) => {
    // a finger that never leaves the button turns nothing
    const { seen, hp } = beam(kind, STEP.siege, () => (kind === jarl ? 0 : BTN.shoot));
    expect(seen.some((e) => e.type === 'turned')).toBe(false);
    expect(hp).toBeLessThan(95);
  });
  it('INK loses the push when he does not press', () => {
    const { seen, hp } = beam(ink, STEP.siege, (t) => (t < BEAM.follows + 14 ? BTN.shoot : 0));
    expect(seen.some((e) => e.type === 'clash')).toBe(true);
    expect(seen.some((e) => e.type === 'turned')).toBe(false);
    expect(hp).toBeLessThan(100);
  });
  it('the card of COACH hits three things', () => {
    const { seen } = beam(coach, STEP.siege, HOW[coach]!.bits);
    expect(new Set(seen.filter((e) => e.type === 'gunhit').map((e) => e.n)).size).toBe(3);
  });
});

describe('the eyes', () => {
  it('shut: any hit counts a little, and a few good ones pop it open', () => {
    const w = at(STEP.siege);
    run(w, 5);
    const [f] = eyesOf(w);
    const hp = () => gunsOf(w).reduce((n, g) => n + g.hp, 0);
    const full = hp();
    expect(isShut(f!)).toBe(true);
    poke(w, f!, 20);
    run(w, 8);
    expect(hp()).toBeLessThan(full);
    expect(isShut(f!)).toBe(true);
    poke(w, f!, 20);
    run(w, 8);
    expect(isRed(f!), 'awake, and it aims').toBe(true);
    expect(w.zones.some((z) => z.kind === ZONE.beam)).toBe(true);
  });
  it('red: one hit, and its beam burns one of its own guns', () => {
    const w = at(STEP.siege);
    const gun = gunsOf(w)[0]!;
    fire(w, gun, gun.tag);
    run(w, 30);
    const [f] = eyesOf(w);
    expect(isRed(f!)).toBe(true);
    poke(w, f!, 5);
    const seen = run(w, 60);
    expect(seen.find((e) => e.type === 'turned')?.n).toBe(BACK.wild);
    expect(gun.hp, 'not the one that fired').toBe(gun.max);
    expect(Math.min(...gunsOf(w).map((g) => g.hp / g.max))).toBeLessThan(1 - TOLL.beam);
    expect(isGold(f!)).toBe(true);
    run(w, LOOK.gold + 10);
    expect(isShut(f!)).toBe(true);
  });
  it('gold: a hit is worth much more than on the lids, and a curd the most of all', () => {
    const cost = (gold: boolean, from: 'melee' | 'back'): number => {
      const w = at(STEP.siege);
      run(w, 5);
      const [f] = eyesOf(w);
      if (gold) Object.assign(f!, { mode: 6, t: 0 });
      poke(w, f!, 20, from);
      run(w, 8);
      return gunsOf(w).reduce((n, g) => n + g.max - g.hp, 0);
    };
    expect(cost(true, 'melee')).toBeGreaterThan(cost(false, 'melee') * 2.5);
    expect(cost(true, 'back')).toBeGreaterThan(cost(true, 'melee') * 1.8);
  });
  it('a curd goes for an open eye first', () => {
    const w = at(STEP.siege, [jarl]);
    run(w, 5);
    const [f] = eyesOf(w);
    Object.assign(f!, { mode: 6, t: 0 });
    Object.assign(w.heroes[0]!, { x: 300, y: 234, face: 1, grounded: 1, vx: 0 });
    launch(w, { kind: MISSILE.curd, from: gunsOf(w)[0]!.id, x: 344, y: 206, vx: 0, vy: 0 });
    const seen = run(w, 80, (t) => (t < 3 ? BTN.smash : 0));
    expect(seen.some((e) => e.type === 'pupil')).toBe(true);
  });
  it('leans down after every gun', () => {
    const w = at(STEP.siege);
    const seen: number[] = [];
    for (let n = 0; n < 3; n++) {
      run(w, 200);
      seen.push(Math.round(eyesOf(w)[0]!.y - LOWER));
      poke(w, gunsOf(w)[0]!, 99999);
      run(w, 5);
    }
    expect(seen).toEqual([EYE.y, EYE.y + EYE.leans, EYE.y + 2 * EYE.leans]);
  });
  it.each([jarl, spider, ink, coach])('hero %i gets to it with his own two feet', (kind) => {
    const w = at(STEP.siege, [kind]);
    run(w, 5);
    const h = w.heroes[0]!;
    Object.assign(h, { x: 360, y: 234, face: 1, gas: 100, grounded: 1 });
    // jump, his free move, and a swing up there
    const seen = run(w, 90, (t) => (t < 14 ? BTN.jump : t > 20 && t < 34 ? BTN.jump : t > 38 && t < 42 ? BTN.smash : 0));
    expect(seen.some((e) => e.type === 'lidhit')).toBe(true);
  });
  it('inside there are two of them, and they are wired to the string that is open', () => {
    const w = at(STEP.inside);
    run(w, 5);
    expect(eyesOf(w)).toHaveLength(2);
    const [f] = eyesOf(w);
    const clamp = clampsOf(w)[0]!;
    Object.assign(f!, { mode: 6, t: 0 });
    poke(w, f!, 40);
    run(w, 6);
    expect(clamp.hp).toBeLessThan(clamp.max * 0.95);
  });
});

describe('the slam', () => {
  const warns = (w: World): number => {
    slam(w, 300);
    let n = 0;
    while (!w.events.some((e) => e.type === 'skydown') && n < 600) {
      run(w, 1);
      n++;
    }
    return n / 60;
  };
  it('gives three and a half seconds the first time, and never less than two and a half', () => {
    const w = at(STEP.siege);
    expect(warns(w)).toBeGreaterThanOrEqual(3.5);
    run(w, SLAM.gone);
    expect(skyOf(w)).toBeUndefined();
    expect(warns(w)).toBeGreaterThanOrEqual(2.5);
  });
  it('when it is down, the soft side hangs over whoever is in the cave', () => {
    const w = at(STEP.siege, [ink]);
    Object.assign(w.heroes[0]!, { x: 300, y: 234 });
    slam(w, 300);
    const hp = () => gunsOf(w).reduce((n, g) => n + g.hp, 0);
    const full = hp();
    const seen = run(w, SLAM.down + 90, (t) => (t > SLAM.down + 10 && t % 20 < 3 ? BTN.smash : 0));
    expect(seen.some((e) => e.type === 'skydown')).toBe(true);
    expect(things(w, FOE.belly)).toHaveLength(1);
    expect(hp()).toBeLessThan(full - 20);
    expect(w.heroes[0]!.hp).toBeGreaterThanOrEqual(100);
    run(w, SLAM.gone);
    expect(things(w, FOE.belly)).toHaveLength(0);
  });
});

describe('mold is mold', () => {
  it.each([jarl, spider, ink, coach])('hero %i: a swing only shows what helps', (kind) => {
    const w = at(STEP.siege, [kind]);
    puff(w, 400);
    run(w, 60, undefined, () => Object.assign(w.heroes[0]!, { x: 330, safe: 9 }));
    const size = w.zones.find((z) => z.kind === ZONE.mold)!.w;
    Object.assign(w.heroes[0]!, { x: 345, face: 1 });
    const seen = run(w, 30, (t) => (t < 3 ? BTN.smash : 0));
    expect(seen.some((e) => e.type === 'moldhint')).toBe(true);
    expect(w.zones.find((z) => z.kind === ZONE.mold)!.w).toBe(size);
  });
  it('one cloud, and it falls to dust at once', () => {
    const w = at(STEP.siege);
    puff(w, 400);
    run(w, 60);
    for (let k = 0; k < 6; k++) w.gas.emit(400, 220, 0, 0, 3);
    const seen = run(w, 30);
    expect(seen.some((e) => e.type === 'moldclear')).toBe(true);
    expect(w.zones.some((z) => z.kind === ZONE.mold)).toBe(false);
  });
  it('the first patch comes alone', () => {
    const w = at(STEP.siege);
    w.safeMode = true;
    poke(w, gunsOf(w)[0]!, 99999);
    for (let n = 0; n < 60 * 60; n++) {
      w.step([0, 0, 0, 0]);
      // somebody has to clean up the socks
      if (n % 60 === 0) w.foes = w.foes.filter((f) => f.kind >= FOE.lever);
      if (!w.events.some((e) => e.type === 'moldpuff')) continue;
      expect(w.zones.filter((z) => z.kind === ZONE.beam || z.kind === ZONE.sky)).toHaveLength(0);
      expect(w.missiles).toHaveLength(0);
      expect(w.run.d).toBeGreaterThan(300);
      return;
    }
    throw new Error('it never came');
  });
});
