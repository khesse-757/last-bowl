import { FOE, MODE, ZONE, type Foe, type Zone } from '../state';
import type { World } from '../world';
import { FOE_GRAVITY, flier } from '../enemies';
import { ROWS } from './roadblocks';
import { add, deckOf, drive, left, RIDE, rideOf, right, ROAD, TIRES } from './convoy';
import { fighters, spawnIn, up, zone } from './kit';

/** How somebody gets aboard: thrown from a car behind, over the side, off a bridge, in from the front, by air, or on a van that keeps pace. */
export type How = 'cat' | 'side' | 'drop' | 'front' | 'air' | 'van';
export type Wave = readonly [at: number, how: How, ...kinds: number[]];

const { sock, cologne, duster, raccoon, bug, can, rat } = FOE;
/** Bus, flatbed, truck. By the end of each there is always something to jump over as well. */
export const WAVES: readonly (readonly Wave[])[] = [
  [
    [150, 'cat', sock, sock, sock], [380, 'side', sock, sock], [520, 'air', duster], [640, 'cat', sock, sock, sock], [860, 'side', cologne, sock, sock],
    [1000, 'van', raccoon], [1060, 'drop', sock, sock], [1200, 'cat', sock, sock, sock], [1390, 'drop', sock, cologne, sock], [1540, 'air', duster, duster],
    [1620, 'side', sock, sock, sock], [1760, 'van', raccoon], [1885, 'cat', sock, sock, sock], [2075, 'side', cologne, sock], [2140, 'drop', sock, sock, sock], [2320, 'cat', sock, sock], [2440, 'side', sock, sock],
  ],
  [
    [215, 'front', rat, sock], [320, 'cat', sock, sock, sock], [460, 'front', can, can], [540, 'van', bug], [660, 'side', sock, sock, cologne], [820, 'front', rat, rat],
    [900, 'cat', sock, sock], [1020, 'front', can, can], [1130, 'van', bug], [1180, 'drop', sock, sock, sock], [1300, 'air', duster], [1400, 'cat', sock, sock, sock],
    [1530, 'front', rat, can], [1620, 'side', cologne, sock, sock], [1720, 'van', bug], [1760, 'front', can, can], [1840, 'cat', sock, sock, sock], [2090, 'side', sock, sock], [2220, 'cat', sock, sock],
  ],
  [[60, 'air', duster, duster], [170, 'side', sock, sock, cologne], [300, 'front', rat, can], [435, 'cat', sock, sock, sock], [520, 'drop', sock, sock],
    // while two of us are out on the road, the truck does not get lonely
    [700, 'side', sock, sock], [880, 'cat', sock, sock, sock], [1030, 'drop', cologne, sock], [1170, 'air', duster], [1300, 'side', sock, sock, sock], [1470, 'cat', sock, sock, sock], [1640, 'drop', sock, cologne]],
]; // prettier-ignore

/** Off he goes, and he comes down exactly there. Nobody is thrown at a truck to miss it. */
function toss(w: World, kind: number, x: number, y: number, to: number, floor: number, air: number): Foe | null {
  const f = spawnIn(w, kind, x, y);
  if (!f) return null;
  const vy = (floor - y) / air - (FOE_GRAVITY * (air + 1)) / 2;
  return Object.assign(f, { mode: MODE.stunned, vx: (to - x) / air, vy, stun: 0, bounces: 0, grounded: 0, face: Math.sign(to - x) || -1 });
}

/** Near the crew, a little apart from each other, and never on an edge. */
function landing(w: World, z: Zone, n: number): number {
  const crew = up(w);
  const mid = crew.length ? crew.reduce((a, h) => a + h.x, 0) / crew.length : z.x;
  const off = (n % 2 ? 1 : -1) * (54 + 26 * (n % 3));
  return Math.max(left(z) + 34, Math.min(right(z) - 34, mid + off));
}

/** When he really jumps: never while something made of concrete is on its way through the same piece of air. */
export function when(part: number, at: number, n: number): number {
  let t = at + n * 16;
  for (const [row] of ROWS[part] ?? []) if (row > t - 42 && row < t + 54) t = row + 42 + n * 5;
  return t;
}

/** Everybody who is due at this step. More friends, more of them, from two sides. */
export function board(w: World, part: number, t: number): void {
  for (const [at, how, ...kinds] of WAVES[part] ?? []) {
    const more = w.crew > 2 && kinds[0] !== undefined && how !== 'van' && how !== 'air' ? [sock] : [];
    [...kinds, ...more].forEach((kind, n) => {
      if (t === (how === 'van' || how === 'air' ? at : when(part, at, n))) arrive(w, how, kind, n);
    });
    // and through another door at the same time
    if (w.crew > 2 && t === when(part, at + 60, 0) && (how === 'cat' || how === 'front'))
      arrive(w, how === 'cat' ? 'drop' : 'side', w.crew > 3 && at % 3 === 0 ? cologne : sock, 3);
  }
}

function arrive(w: World, how: How, kind: number, n: number): void {
  const z = deckOf(w);
  const to = landing(w, z, n);
  if (how === 'cat') {
    const car = rideOf(w, RIDE.catapult);
    const x = car ? car.x : left(z) - 72;
    if (toss(w, kind, x, TIRES - 40, to, z.y, 46)) w.emit('spring', x, ROAD - 30);
  } else if (how === 'side') toss(w, kind, Math.max(left(z) + 40, Math.min(right(z) - 40, to)), ROAD - 4, to, z.y, 34);
  else if (how === 'drop') toss(w, kind, to + 40, -10, to, z.y, 40);
  else if (how === 'front') toss(w, kind, right(z) + 70, ROAD - 10, right(z) - 40 - n * 24, z.y, 36);
  else if (how === 'air') spawnIn(w, kind, n % 2 ? right(z) + 30 : left(z) - 30, 60, 0, 0);
  else {
    const van = rideOf(w, RIDE.van) ?? add(w, RIDE.van, -60);
    const f = spawnIn(w, kind, van.x, van.y, 0, 0);
    if (f) Object.assign(f, { grounded: 1, y: van.y, face: 1 });
  }
}

/** The car with the big spoon, and the van with somebody on its roof. They come when they are needed and drop back when they are not. */
export function escorts(w: World, part: number, t: number): void {
  const z = deckOf(w);
  const soon = (how: How, lead: number, tail: number) => (WAVES[part] ?? []).some(([at, h]) => h === how && t > at - lead && t < at + tail);
  const cat = rideOf(w, RIDE.catapult);
  if (soon('cat', 130, 90)) {
    const car = cat ?? zone(w, ZONE.plat, -70, TIRES, -40, 6, { owner: RIDE.catapult });
    car.x += Math.max(-3, Math.min(3, (left(z) - 72 - car.x) * 0.05));
  } else if (cat && (cat.x -= 2.4) < -90) w.zones = w.zones.filter((o) => o !== cat);
  const van = rideOf(w, RIDE.van);
  if (!van) return;
  const mine = fighters(w).filter((f) => !flier(f) && Math.abs(f.y - van.y) < 3 && Math.abs(f.x - van.x) < van.w / 2 + 16);
  // whoever rides on it stays on it
  for (const f of mine) if (f.grounded) f.x = Math.max(van.x - 24, Math.min(van.x + 24, f.x));
  drive(w, van, mine.length ? left(z) - 66 : -200, 2.2);
  if (!mine.length && van.x < -80) w.zones = w.zones.filter((o) => o !== van);
}
