import { describe, expect, it } from 'vitest';
import { startScene } from '../src/sim/scenes';
import { deckOf, NEAR, RIDE, rideOf } from '../src/sim/scenes/convoy';
import { HOG_AT } from '../src/sim/scenes/truck';
import { STEP } from '../src/sim/scenes/finale';
import { ROOMS } from '../src/sim/rooms';
import { dropFood } from '../src/sim/combat';
import { ACT, FOE, HERO, PICKUP, ZONE, type Hero, type Zone } from '../src/sim/state';
import { offerToppings } from '../src/sim/pickups';
import { WHEELS } from '../src/render/tires';
import type { World } from '../src/sim/world';
import { BTN, world } from './helpers';

const enter = (scene: number, part: number, crew: number[]): World => {
  const w = world(
    ROOMS.findIndex((r) => r.scene === scene),
    crew,
  );
  startScene(w, part);
  return w;
};
/** Everything that moves under somebody's feet in this game: a name, how to get there, and which floor it is. */
const FLOORS: readonly (readonly [string, (crew: number[]) => World, (w: World) => Zone])[] = [
  ['the bus', (c) => enter(5, 0, c), (w) => deckOf(w)],
  ['the flatbed', (c) => enter(5, 1, c), (w) => deckOf(w)],
  ['the truck', (c) => enter(5, 2, c), (w) => deckOf(w)],
  ['the climb', (c) => enter(8, STEP.climb, c), (w) => w.zones.filter((z) => z.kind === ZONE.plat).sort((a, b) => b.y - a.y)[0]!],
  ['the fondue', (c) => enter(8, STEP.pot, c), (w) => w.zones.filter((z) => z.kind === ZONE.plat)[1]!],
];
const quiet = (w: World): void => {
  w.foes = w.foes.filter((f) => f.kind === FOE.cheese);
  w.missiles = [];
  w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
};
const stand = (w: World, floor: Zone): Hero => {
  const h = w.heroes[0] as Hero;
  Object.assign(h, { x: floor.x - 20, y: floor.y, vx: 0, vy: 0, grounded: 1, gas: 100, hp: 50, act: ACT.free, safe: 200, face: 1 });
  return h;
};
/** On its floor, and not a step away from where it was put on it. */
const rides = (w: World, floor: Zone, find: () => { x: number; y: number } | undefined, steps: number, lead: number): void => {
  const at = find()!;
  const off = at.x - floor.x;
  for (let n = 0; n < steps; n++) {
    quiet(w);
    w.step([0, 0, 0, 0]);
    const now = find();
    if (!now) return expect(n).toBeGreaterThan(steps / 2);
    expect(Math.abs(now.y - (floor.y - lead)), `height at step ${n}`).toBeLessThan(2);
    expect(Math.abs(now.x - floor.x - off), `place at step ${n}`).toBeLessThan(4);
  }
};

describe.each(FLOORS)('on %s', (_, go, floorOf) => {
  it("COACH's camp stands where he stands, heals there, and rides along", () => {
    const w = go([HERO.coach]);
    const h = stand(w, floorOf(w));
    w.step([BTN.support, 0, 0, 0]);
    for (let n = 0; n < 14; n++) {
      quiet(w);
      w.step([0, 0, 0, 0]);
    }
    const camp = w.zones.find((z) => z.kind === ZONE.camp)!;
    const floor = floorOf(w);
    expect(Math.abs(camp.y - floor.y)).toBeLessThan(2);
    const hp = h.hp;
    rides(w, floor, () => w.zones.find((z) => z.kind === ZONE.camp), 120, 0);
    expect(h.hp).toBeGreaterThan(hp);
  });

  it("JARL's wall, a cloud of scent, food, a topping and a cake ride along", () => {
    for (const what of ['wall', 'scent', 'food', 'topping', 'cake'] as const) {
      const w = go([HERO.jarl]);
      w.pickups = [];
      const floor = floorOf(w);
      const h = stand(w, floor);
      const at = { x: floor.x + 14, y: floor.y };
      let lead = 0;
      if (what === 'wall') {
        for (let n = 0; n < 60 && !w.zones.some((z) => z.kind === ZONE.wall); n++) {
          quiet(w);
          w.step([BTN.down, 0, 0, 0]);
        }
      } else if (what === 'scent') w.zones.push({ id: w.id(), kind: ZONE.scent, owner: 255, ...at, w: 34, h: 62, t: 0, life: 200, hp: 1 });
      else if (what === 'food') {
        h.hp = 100;
        dropFood(w, at.x, at.y - 20);
        for (let n = 0; n < 50; n++) {
          quiet(w);
          w.step([0, 0, 0, 0]);
        }
      } else {
        h.x = floor.x - 40;
        lead = 30;
        if (what === 'cake')
          w.pickups.push({ id: w.id(), kind: PICKUP.cake, sub: 0, x: at.x, y: at.y - lead, vx: 0, vy: 0, t: 0, life: 900 });
        else {
          offerToppings(w, floor.x, floor.y - lead, 900);
          w.pickups = [{ ...w.pickups[1]!, x: at.x }];
        }
        w.run.robots = 1;
        w.run.picked = 15;
        h.hp = 100;
      }
      const kind = what === 'wall' ? ZONE.wall : ZONE.scent;
      const find = () => (what === 'wall' || what === 'scent' ? w.zones.find((z) => z.kind === kind) : w.pickups[0]);
      expect(find(), what).toBeDefined();
      rides(w, floor, find, 100, lead);
    }
  });
});

describe('when the floor goes', () => {
  it('a camp falls to the next floor, or away for good', () => {
    const w = enter(5, 1, [HERO.coach]);
    const floor = deckOf(w);
    w.zones.push({ id: w.id(), kind: ZONE.camp, owner: 0, x: floor.x, y: floor.y, w: 148, h: 70, t: 0, life: 900, hp: 1 });
    floor.x += 900;
    Object.assign(w.heroes[0]!, { x: floor.x, y: floor.y });
    const camp = w.zones.at(-1)!;
    for (let n = 0; n < 30; n++) {
      quiet(w);
      if (camp.y < 230) floor.x = 1400;
      w.step([0, 0, 0, 0]);
    }
    expect(camp.y).toBeGreaterThan(floor.y + 20);
  });

  it("INK's tiger runs on the deck and never over its edge", () => {
    const w = enter(5, 2, [HERO.ink]);
    const floor = deckOf(w);
    Object.assign(stand(w, floor), { x: floor.x - floor.w / 2 + 50 });
    w.step([BTN.support, 0, 0, 0]);
    for (let n = 0; n < 200; n++) {
      quiet(w);
      w.step([0, 0, 0, 0]);
      const cat = w.zones.find((z) => z.kind === ZONE.tiger);
      if (!cat) continue;
      expect(cat.y).toBeCloseTo(floor.y, 0);
      expect(cat.x).toBeGreaterThan(floor.x - floor.w / 2 - 6);
    }
  });

  it("SPIDER's car comes up onto the truck and hits whoever stands there", () => {
    const w = enter(5, 2, [HERO.spider]);
    const floor = deckOf(w);
    stand(w, floor);
    let on = 0;
    w.step([BTN.support, 0, 0, 0]);
    for (let n = 0; n < 160; n++) {
      quiet(w);
      w.step([0, 0, 0, 0]);
      const car = w.zones.find((z) => z.kind === ZONE.car);
      if (car && Math.abs(car.x - floor.x) < 100 && Math.abs(car.y - floor.y) < 2) on++;
    }
    expect(on).toBeGreaterThan(5);
  });
});

describe('everything on that road', () => {
  it("the hog's tires are below the truck's, and every tire touches the same road", () => {
    const w = enter(5, 2, [HERO.jarl]);
    w.run.partT = HOG_AT - 1;
    for (let n = 0; n < 60; n++) w.step([0, 0, 0, 0]);
    const hog = w.foes.find((f) => f.kind === FOE.hog)!;
    const truck = WHEELS[RIDE.truck]!.foot;
    expect(hog.y).toBeGreaterThanOrEqual(NEAR - 1);
    expect(hog.y - truck).toBeGreaterThan(8);
    for (const { foot } of Object.values(WHEELS)) {
      expect(foot).toBeLessThan(hog.y);
      expect(Math.abs(foot - truck)).toBeLessThan(8);
    }
    expect(rideOf(w, RIDE.truck)).toBeDefined();
  });

  it.each([HERO.jarl, HERO.spider, HERO.ink, HERO.coach])('hero %i can hit him from the deck, with a swing and with a shot', (kind) => {
    for (const button of [BTN.smash, BTN.shoot]) {
      const w = enter(5, 2, [kind]);
      w.run.partT = HOG_AT - 1;
      for (let n = 0; n < 200; n++) {
        Object.assign(w.heroes[0]!, { hp: 100, x: 480, y: 188, safe: 9 });
        w.step([0, 0, 0, 0]);
      }
      const f = w.foes.find((o) => o.kind === FOE.hog)!;
      const was = f.hp;
      for (let n = 0; n < 90; n++) {
        quiet(w);
        w.foes = [f];
        Object.assign(f, { rest: 99, mode: 0 });
        Object.assign(w.heroes[0]!, { hp: 100, x: f.x - 40, y: 188, face: 1, safe: 9 });
        w.step([n % 30 < 3 ? button : 0, 0, 0, 0]);
      }
      expect(f.hp, `button ${button}`).toBeLessThan(was);
    }
  });
});
