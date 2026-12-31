import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { BTN, type Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { BIKES, HOG_TALE } from '../src/sim/scenes/beats';
import { bikesOf, GUEST, kindOf, riding, theHorn } from '../src/sim/scenes/bikers';
import { deckOf, NEAR, RIDE } from '../src/sim/scenes/convoy';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { HOG_AT } from '../src/sim/scenes/truck';
import { ACT, FOE, HERO, MODE, ZONE, type Foe, type Hero } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const bridge = (crew: readonly number[]) => {
  const w = new World(5, FIRST_SCENE + 4, crew, defaultTuning());
  startScene(w, 2);
  return w;
};
/** Nobody dies while we look. `play` holds the buttons of each seat. */
function go(w: World, steps: number, play: (n: number) => number[] = () => []) {
  const seen = new Set<string>();
  for (let n = 0; n < steps; n++) {
    for (const h of w.heroes) if (h.on) h.hp = 100;
    w.run.bowls = 6;
    w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
    w.step([0, 1, 2, 3].map((i) => play(n)[i] ?? 0) as unknown as Inputs);
    for (const e of w.events) seen.add(e.type);
  }
  return seen;
}
const ring = (w: World) => {
  go(w, BIKES.horn + 60);
  const horn = theHorn(w) as Foe;
  expect(horn).toBeDefined();
  hitFoe(w, horn, { damage: 60, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
};
const seated = (w: World, kind: number) =>
  w.heroes.some((h) => h.on && h.kind === kind && h.act === ACT.ride && bikesOf(w).some((z) => z.id === h.ride));

describe('the bikers', () => {
  it('a golden horn comes down, and hitting it brings two bikes', () => {
    const w = bridge([HERO.jarl]);
    ring(w);
    expect(theHorn(w)).toBeUndefined();
    expect(bikesOf(w).map((z) => z.owner)).toEqual([RIDE.bike, RIDE.inkBike]);
    expect(riding(w)).toBe(true);
  });

  it.each([
    ['SPIDER', [HERO.spider], [HERO.spider]],
    ['INK', [HERO.ink], [HERO.ink]],
    ['both', [HERO.spider, HERO.ink], [HERO.spider, HERO.ink]],
    ['all four', [0, 1, 2, 3], [HERO.spider, HERO.ink]],
  ] as const)('%s: whoever plays them rides himself', (_, crew, riders) => {
    const w = bridge(crew);
    ring(w);
    go(w, 260);
    for (const kind of riders) expect(seated(w, kind), `hero ${kind}`).toBe(true);
    for (const z of bikesOf(w)) if (!(riders as readonly number[]).includes(kindOf(z))) expect(z.hp).toBe(GUEST);
  });

  it.each([
    ['JARL', [HERO.jarl]],
    ['COACH', [HERO.coach]],
  ] as const)('%s alone gets both of them as guests, and they ride off again', (_, crew) => {
    const w = bridge(crew);
    ring(w);
    go(w, 200);
    expect(bikesOf(w).map((z) => z.hp)).toEqual([GUEST, GUEST]);
    go(w, BIKES.long + 300);
    expect(bikesOf(w)).toHaveLength(0);
  });

  it.each([
    ['two SPIDERs', [HERO.spider, HERO.spider], 3],
    ['two INKs', [HERO.ink, HERO.jarl, HERO.ink], 3],
    ['two of each', [HERO.spider, HERO.ink, HERO.spider, HERO.ink], 4],
  ] as const)('%s: everybody who rides gets a bike of his own', (_, crew, bikes) => {
    const w = bridge(crew);
    ring(w);
    go(w, 420);
    expect(bikesOf(w)).toHaveLength(bikes);
    const riders = w.heroes.filter((h) => h.on && (h.kind === HERO.spider || h.kind === HERO.ink));
    for (const h of riders) expect(h.act).toBe(ACT.ride);
    expect(new Set(riders.map((h) => h.ride)).size).toBe(riders.length);
  });

  it('he steers it, jumps up onto the truck and down again, and cannot fall off', () => {
    const w = bridge([HERO.spider]);
    ring(w);
    go(w, 260);
    const h = w.heroes[0] as Hero;
    const bike = () => bikesOf(w).find((z) => z.owner === RIDE.bike)!;
    go(w, 60, () => [BTN.left]);
    const from = bike().x;
    go(w, 40, () => [BTN.right]);
    expect(bike().x).toBeGreaterThan(from + 60);
    const heights = new Set<number>();
    const bowls = w.run.bowls;
    go(w, 420, (n) => {
      heights.add(bike().y);
      return [(bike().x > deckOf(w).x ? BTN.left : BTN.right) | (n % 90 < 4 ? BTN.jump : 0) | (n % 90 > 70 ? BTN.down : 0)];
    });
    expect(heights.has(deckOf(w).y), 'on the truck').toBe(true);
    expect(heights.has(NEAR), 'on the road').toBe(true);
    expect(h.act).toBe(ACT.ride);
    expect(w.run.bowls).toBe(bowls);
    // and at the end he is back on the truck, on his feet
    go(w, BIKES.long);
    expect(h.act).not.toBe(ACT.ride);
    expect(Math.abs(h.y - deckOf(w).y)).toBeLessThan(3);
  });

  it('SPIDER kicks mopeds into the sea, and what is behind INK burns', () => {
    const w = bridge([HERO.spider, HERO.ink]);
    ring(w);
    const seen = go(w, 700, (n) => [n % 20 < 3 ? BTN.smash : 0, 0]);
    expect(seen.has('scream')).toBe(true);
    expect(seen.has('sea')).toBe(true);
    const ink = bikesOf(w).find((z) => z.owner === RIDE.inkBike)!;
    w.foes = [];
    go(w, 1);
    const near = (dx: number) => {
      ink.y = NEAR;
      const f = Object.assign(spawnFoe(w, FOE.scooter, ink.x + dx, NEAR), { hp: 12, max: 12 });
      go(w, 3);
      return !w.foes.includes(f);
    };
    expect(near(-110), 'behind him').toBe(true);
    expect(near(110), 'in front of him').toBe(false);
  });

  it.each([HERO.spider, HERO.ink])('the Special out of the saddle ends on the truck, not on the road (hero %i)', (kind) => {
    const w = bridge([kind]);
    ring(w);
    go(w, 260);
    const h = w.heroes[0] as Hero;
    go(w, 70, () => [BTN.right]);
    expect(h.act).toBe(ACT.ride);
    h.special = 100;
    go(w, 400, (n) => [n < 4 ? BTN.special : 0]);
    expect(w.run.bowls).toBe(6);
    expect(h.act === ACT.ride || h.y < 200).toBe(true);
  });

  it.each([0, 1])('hurts the Road Hog from the road and from the roof (%i)', (roof) => {
    const w = bridge([HERO.jarl]);
    ring(w);
    go(w, 120);
    const z = bikesOf(w)[0]!;
    const hog = spawnFoe(w, FOE.hog, z.x, NEAR);
    const before = hog.hp;
    for (let n = 0; n < 60; n++) {
      Object.assign(z, { x: hog.x, y: roof ? deckOf(w).y : NEAR, h: 0 });
      go(w, 1);
    }
    expect(hog.hp).toBeLessThan(before);
  });

  it('works once more against the Road Hog, and never a third time', () => {
    const w = bridge([HERO.jarl]);
    let drops = 0;
    let was = false;
    for (let n = 0; n < HOG_TALE.end + BIKES.again + 1500; n++) {
      go(w, 1);
      const hog = w.foes.find((f) => f.kind === FOE.hog);
      if (hog) hog.hp = Math.max(hog.hp, hog.max * 0.9);
      const horn = theHorn(w);
      if (horn && !was) drops++;
      was = !!horn;
      if (horn && horn.mode !== MODE.dying && n % 40 === 0)
        hitFoe(w, horn, { damage: 60, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    }
    expect(w.run.partT).toBeGreaterThan(HOG_AT);
    expect(drops).toBe(2);
  });
});

describe('after the Road Hog', () => {
  it('the truck brakes under the crew and never leaves without them', () => {
    const w = bridge([HERO.ink]);
    go(w, 30);
    Object.assign(w.run, { part: 3, partT: 0 });
    const bowls = w.run.bowls;
    let furthest = 0;
    for (let n = 0; n < 316; n++) {
      go(w, 1);
      furthest = Math.max(furthest, Math.abs(deckOf(w).x - 500));
    }
    expect(furthest).toBeLessThan(20);
    expect(w.run.bowls).toBe(bowls);
  });
});

describe('his own tricks on the truck', () => {
  it.each([0, 1, 2, 3])('hero %i stays on the roof through his whole Special, right at the back of it', (kind) => {
    const w = bridge([kind]);
    go(w, 30);
    const h = w.heroes[0] as Hero;
    Object.assign(h, { x: deckOf(w).x - deckOf(w).w / 2 + 30, special: 100, face: -1 });
    let used = false;
    go(w, 400, (n) => {
      used ||= h.act === ACT.signature;
      return [n < 4 ? BTN.special : 0];
    });
    expect(used).toBe(true);
    expect(w.run.bowls).toBe(6);
    expect(Math.abs(h.y - deckOf(w).y)).toBeLessThan(3);
  });

  it.each([-1, 1])('drops SPIDER before the end of the roof, not on the road (direction %i)', (dir) => {
    const w = bridge([HERO.spider]);
    go(w, 30);
    const h = w.heroes[0] as Hero;
    const { x, y } = deckOf(w);
    Object.assign(h, { x, y, act: ACT.ride, t: 0, combo: 1 });
    const car = { id: w.id(), kind: ZONE.car, owner: 0, x, y, w: 60, h: 30, t: 30, life: 900, hp: dir };
    w.zones.push(car);
    h.ride = car.id;
    go(w, 300);
    expect(h.act).not.toBe(ACT.ride);
    expect(Math.abs(h.y - deckOf(w).y)).toBeLessThan(3);
  });
});
