import { toward } from '../body';
import { hitFoe } from '../combat';
import { dirX } from '../input';
import { ACT, FOE, HERO, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { peace } from './peace';
import { arc, cakes, checkpoint, fighters, finish, first, FIRST, glide, lastHit, say, zone, zonesOf, type Goal, type Scene } from './kit';
import { board, escorts, WAVES } from './boarding';
import { add, ahead, asphalt, deckOf, drive, givesUp, HOME, left, ORDER, rails, RIDE, rideOf, right, ROAD, traffic } from './convoy';
import { hog, hogComing, hogSoak, sorryHog } from './hog';
import { HOG_SEES, HOG_TALE } from './beats';
import { tell } from './tales';
import { dropped, gone, lands } from './lift';
import { isLow, roadblocks } from './roadblocks';

/** When the Road Hog catches up with the truck. */
export const HOG_AT = 700;
/** The gate between two places: the owner of a board nobody stands on, and when it shows up in a ride. */
export const GATE = 30;
const GATE_AT = 60;
/** From the last hit to the open door. */
const STOPS = HOG_SEES.done;
/** How fast the world runs past: city, tunnel, bridge, and braking. */
const SPEEDS = [8, 10, 11, 0] as const;

export const truck: Scene = {
  start(w, part) {
    const z = add(w, ORDER[Math.min(2, part)]!, HOME);
    let n = 0;
    for (const h of w.heroes)
      if (h.on) {
        const x = HOME - 70 + n++ * 32;
        Object.assign(h, { x, y: z.y, homeX: x, homeY: z.y });
      }
    w.run.b = SPEEDS[part] ?? 8;
    if (!part) dropped(w);
    if (!part) cakes(w, [...arc(HOME - 130, z.y - 34, 5), ...arc(HOME + 40, z.y - 50, 5)]);
  },
  step(w) {
    const { run } = w;
    const braking = run.part > 2;
    run.b = toward(run.b, SPEEDS[run.part] ?? 0, braking ? 0.1 : 0.03);
    run.d += run.b;
    if (run.t === 90) say(w, 11);
    if (traffic(w)) {
      // the scroll goes on, so only the clock starts over
      Object.assign(run, { part: run.part + 1, partT: 0, a: 0, c: 0 });
      checkpoint(w, run.part);
    }
    if (!braking) {
      board(w, run.part, run.partT);
      if (run.part === 2 && run.partT === HOG_AT) hogComing(w);
      if (run.part === 1 && run.partT === 420) zone(w, ZONE.plat, 40, 218, 34, 6, { owner: RIDE.bike });
    }
    if (run.part && run.part < 3 && run.partT === GATE_AT) zone(w, ZONE.plat, 1360, ROAD, -1, 1, { owner: GATE });
    for (const z of zonesOf(w, ZONE.plat, GATE)) z.x -= run.b;
    w.zones = w.zones.filter((z) => z.owner !== GATE || z.kind !== ZONE.plat || z.x > -200);
    escorts(w, run.part, run.partT);
    roadblocks(w);
    bike(w);
    rails(w);
    asphalt(w);
    // whoever falls off a truck at this speed is not coming back
    w.foes = w.foes.filter((f) => f.kind === FOE.hog || f.kind === FOE.coo || f.y < ROAD - 6 || !f.grounded);
    if (braking) {
      peace(w);
      sorryHog(w);
    } else if (run.part === 2) {
      tell(w, HOG_TALE);
      if (run.partT === HOG_TALE.end + 20) say(w, 12);
    }
    gone(w);
    if (braking && run.partT > STOPS) finish(w);
  },
  floor: () => ROAD,
  brain: (w, f) => (f.kind === FOE.hog ? (hog(w, f), true) : f.kind === FOE.coo && (lands(f), true)),
  soak: (w, f, from) => (f.kind === FOE.hog ? hogSoak(w, f, from) : 1),
  killed(w, f) {
    if (f.kind !== FOE.hog) return;
    lastHit(w, f.x, f.y - 50);
    Object.assign(w.run, { part: 3, partT: 0 });
    w.missiles = [];
    w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
  },
  /** Three rides. The boss is the last third of the last one. */
  far: (w) => Math.min(1, (w.run.part + w.run.partT / 3200) / 3),
  guide,
};

/** What a robot has to know: duck, jump, get off this thing, and stay away from the edges. */
function guide(w: World, i: number): Goal | null {
  const h = w.heroes[i] as Hero;
  const z = deckOf(w);
  const over: Goal = { x: h.x, y: h.y - 50, hurry: true };
  for (const o of zonesOf(w, ZONE.hazard)) {
    const gap = o.x - o.w / 2 - h.x;
    if (gap < -o.w - 30 || gap > 110) continue;
    if (!isLow(o.owner)) return { x: h.x, y: h.y, duck: true };
    if (gap < 62) return over;
  }
  const f = w.foes.find((o) => o.kind === FOE.hog && o.mode === MODE.act && o.bounces < 2);
  if (f) {
    const gap = (h.x - f.x) * f.face;
    if (gap > -50 && gap < 170) {
      if (!f.bounces) return { x: h.x, y: h.y, duck: true };
      if (gap < 140) return over;
    }
  }
  const next = ahead(w);
  if (givesUp(w) && next && h.x < left(next) + 20) {
    const open = left(next) - right(z);
    if (h.x < right(z) - 30 || open > 70) return { x: right(z) - 24, y: z.y, hurry: true };
    return { x: h.x + 80, y: h.y - 50, hurry: true };
  }
  const on = givesUp(w) && next ? next : z;
  if (h.x < left(on) + 24 || h.x > right(on) - 16) return { x: h.x < on.x ? left(on) + 60 : right(on) - 50, y: on.y, hurry: true };
  const near = fighters(w).filter((o) => o.x > left(on) - 10 && o.x < right(on) + 10);
  return near.length ? null : { x: on.x - 60 + i * 40, y: on.y };
}

/** A motorbike with nobody on it. SPIDER knows what to do. It rams whoever else is on the road. */
function bike(w: World): void {
  const z = rideOf(w, RIDE.bike);
  if (!z) return;
  const i = w.heroes.findIndex((h) => h.on && h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < 24);
  const h = w.heroes[i];
  const deck = deckOf(w);
  z.hp = h?.kind === HERO.spider ? 1 : 0;
  if (h) first(w, FIRST.bike, i);
  if (!h || h.kind !== HERO.spider) {
    // it waits right behind, where he can see it
    drive(w, z, left(deck) - 36 + Math.sin(w.run.t * 0.02) * 8, 1.4);
    return;
  }
  // the stick steers the bike, and he just sits on it
  const dx = h.act === ACT.free ? dirX(h.held) * 4.4 : 0;
  h.vx = 0;
  h.x = z.x;
  glide(w, z, Math.max(150, Math.min(right(deck) + 60, z.x + dx)) - z.x, 0);
  for (const f of fighters(w).filter((o) => o.y > deck.y + 6)) {
    if (Math.abs(f.x - z.x) > 46 || !dx || f.freeze) continue;
    ram(w, f, i, dx);
  }
  const car = rideOf(w, RIDE.catapult);
  if (car && dx && Math.abs(car.x - z.x) < 44) {
    w.zones = w.zones.filter((o) => o !== car);
    w.emit('crash', car.x, ROAD - 20);
    w.emit('slam', car.x, ROAD - 20, i, 2);
  }
  if (w.run.t % 7 === 0) w.gas.emit(z.x - 18, z.y + 8, -2.4, -0.2, HERO.spider, 0.3, i, 0);
}

const ram = (w: World, f: Foe, who: number, dx: number): void =>
  hitFoe(w, f, { damage: 12, dir: Math.sign(dx), push: 260, lift: 120, stunMs: 500, freezeMs: 90, shake: 3, who, from: 'support' });

/** City, tunnel, bridge: which one is left of the gate, which one is right of it, and where the gate is. */
export function places(w: World): { now: number; next: number; x: number } {
  const part = Math.min(2, w.run.part);
  const [gate] = zonesOf(w, ZONE.plat, GATE);
  if (gate) return { now: part - 1, next: part, x: gate.x };
  const now = part && w.run.part < 3 && w.run.partT < GATE_AT ? part - 1 : part;
  return { now, next: now, x: 1e6 };
}

/** The footbridges people drop from, for the drawing: where the next one is. */
export function footbridge(w: World): number | null {
  const { part, partT, b } = w.run;
  for (const [at, how] of WAVES[part] ?? []) if (how === 'drop' && Math.abs(at + 14 - partT) < 90) return HOME + (at + 14 - partT) * b;
  return null;
}
