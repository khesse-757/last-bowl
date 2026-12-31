import { deckOf, givesUp, ORDER, RIDE, ROAD, TIRES } from '../sim/scenes/convoy';
import { BLOCK, comingSoon, isLow } from '../sim/scenes/roadblocks';
import { footbridge, GATE } from '../sim/scenes/truck';
import { GUEST, leaving, rolling, SEAT, theHorn, TRAIL } from '../sim/scenes/bikers';
import { FOE, ZONE, type Zone } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

const NAMES: Readonly<Record<number, string>> = {
  [RIDE.bus]: 'bus',
  [RIDE.flatbed]: 'flatbed',
  [RIDE.truck]: 'truck',
  [RIDE.van]: 'fishvan',
};
/** Sheet and clip of everything that comes at the crew. */
const BLOCKS: Readonly<Record<number, readonly [string, string]>> = {
  [BLOCK.sign]: ['hangs', 'sign'],
  [BLOCK.girder]: ['hangs', 'girder'],
  [BLOCK.arch]: ['arch', 'arch'],
  [BLOCK.concrete]: ['stands', 'concrete'],
  [BLOCK.beam]: ['beam', 'beam'],
};

/** Behind everybody: the gate between two places, the footbridge, and everything with wheels. */
export function convoySet(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  // standing still, the wheels stand still
  const roll = w.run.b > 0.4 ? t : 0;
  const bridge = footbridge(w);
  if (bridge !== null) put('footbridge', 0, bridge, 34);
  // on their way into the sea, on the far side of everything
  for (const z of w.zones)
    if (z.kind === ZONE.plat && z.owner === RIDE.flung) put('moped', frameAt(clip('moped', 'fly'), z.t), z.x, z.y + 20);
  for (const z of w.zones) {
    if (z.kind !== ZONE.plat) continue;
    if (z.owner === GATE) put('mouth', 0, z.x, z.y);
    else if (z.owner === RIDE.catapult) {
      const threw = w.foes.some((f) => f.kind === FOE.sock && f.t < 16 && Math.abs(f.x - z.x) < 90 && !f.grounded);
      put('catapult', frameAt(clip('catapult', threw ? 'end' : 'go'), roll), z.x, z.y);
      dust(put, clip, z.x - 40, TIRES, t);
    } else if (z.owner === RIDE.bike || z.owner === RIDE.inkBike) motorbike(w, z, put, clip);
    else if (z.owner === RIDE.flung) continue;
    else {
      const name = NAMES[z.owner];
      if (!name) continue;
      const n = (ORDER as readonly number[]).indexOf(z.owner);
      const tired = name === 'truck' ? w.run.b < 0.4 : n >= 0 && (n < w.run.part || (n === w.run.part && givesUp(w)));
      put(name, frameAt(clip(name, tired ? 'end' : 'go'), name === 'truck' ? roll : t), z.x, z.y);
      if (w.run.b > 1) for (const s of [-0.5, 0.1]) dust(put, clip, z.x + z.w * s, TIRES, t + (s > 0 ? 9 : 0));
    }
  }
}

/** How the bike leans: up on the back wheel when he pushes it, nose down when it falls. */
export const tiltOf = (w: World, z: Zone): 'go' | 'up' | 'air' | 'down' => {
  if (!rolling(w, z)) return z.h < 1 ? 'air' : 'down';
  const h = w.heroes[z.hp - 1];
  const pushes = h ? h.vx > 2.6 : z.owner === RIDE.bike ? z.t % 130 < 46 : z.t % 210 < 30;
  return pushes && z.hp ? 'up' : 'go';
};

function motorbike(w: World, z: Zone, put: Put, clip: ClipOf): void {
  const ink = z.owner === RIDE.inkBike;
  const t = w.run.tick;
  if (ink && !leaving(w, z))
    for (let n = 0; n < TRAIL.long / 24; n++) {
      // it burns low at the end, and it follows him through the air a little late
      const lag = rolling(w, z) ? 0 : Math.min(0, z.h) * n * 1.4;
      put('inktrail', frameAt(clip('inktrail', 'loop'), t + n * 5), z.x - 34 - n * 24, z.y + 2 - lag, { alpha: 1 - n * 0.115 });
    }
  const lean = tiltOf(w, z);
  const sheet = ink ? 'bikeink' : 'bikered';
  put(sheet, frameAt(clip(sheet, lean), t), z.x, z.y);
  if (z.hp !== GUEST) return;
  const hero = ink ? 'ink' : 'spider';
  const pose = leaving(w, z) || z.t < 90 ? 'bikewave' : !ink && z.t % 90 < 14 ? 'bikekick' : 'bike';
  put(hero, frameAt(clip(hero, pose), t), z.x - (lean === 'up' ? 9 : 4), z.y - SEAT - (lean === 'up' ? 4 : 0));
}

function dust(put: Put, clip: ClipOf, x: number, y: number, t: number): void {
  for (let i = 0; i < 2; i++) {
    const u = (t + i * 11) % 22;
    put('fx', frameAt(clip('fx', 'dust'), u), x - u * 2.4, y - u * 0.3, { alpha: 0.7 - u / 36, tint: 0xb9a4e0 });
  }
}

/** In front of everybody: what weighs a ton, and the word that says what to do about it. */
export function convoyFront(w: World, put: Put, clip: ClipOf, left: number, width: number): void {
  const t = w.run.tick;
  for (const z of w.zones) {
    const [sheet, name] = (z.kind === ZONE.hazard && BLOCKS[z.owner]) || [];
    if (!sheet || !name) continue;
    put(sheet, clip(sheet, name).frames[0] ?? 0, z.x, z.y);
    // it scrapes, and it rains bits
    if (isLow(z.owner)) {
      dust(put, clip, z.x + 10, ROAD, t);
      dust(put, clip, z.x + 20, ROAD - 4, t + 6);
    } else dust(put, clip, z.x + 14, z.y + 2, t);
  }
  const horn = theHorn(w);
  if (horn) put('goldhorn', frameAt(clip('goldhorn', 'loop'), t), horn.x, horn.y + 14, { rim: t % 40 < 20 ? 0xffd34d : undefined });
  const { y } = deckOf(w);
  for (const o of comingSoon(w)) {
    // it slides in, and the last third of a second it stands still and screams
    const late = Math.max(0, o.left - 80) * 7;
    const jolt = o.left < 24 ? (t % 4 < 2 ? 1 : -1) : 0;
    put('warn', frameAt(clip('warn', o.low ? 'jump' : 'duck'), t), left + width - 42 + late + jolt, y - (o.low ? 20 : 74));
  }
}
