import { FLOOR } from '../sim/rooms';
import { BOWL_UP, POT, WRONG } from '../sim/scenes/booth';
import { taleOf, theTin } from '../sim/scenes/tales';
import type { Zone } from '../sim/state';
import type { World } from '../sim/world';
import { PHASE } from '../sim/state';
import { BLUE } from '../sim/scenes/outro';
import { STEPS } from '../sim/scenes/stoop';
import type { ClipOf, Put } from './cast';
import type { Light } from './pipeline';
import { frameAt } from './clips';

const LIFTS = WRONG.grabs;
/** How far the big face is on its way back through the roof. The bowl goes with it. */
export const upAgain = (partT: number): number => Math.max(0, partT - WRONG.gone - 4) ** 2 * 0.42;

/** One bowl for everybody, until something takes it. */
export function sharedTable(w: World, z: Zone, put: Put, clip: ClipOf): void {
  const gone = w.run.part === 1 && w.run.partT >= LIFTS;
  put('shared', frameAt(clip('shared', gone ? 'bare' : 'full'), w.run.tick), z.x, z.y);
}

/** Up it goes, in front of a very big green face, and in it goes. */
export function bowlLeaves(w: World, put: Put, clip: ClipOf): void {
  const { part, partT } = w.run;
  if (part !== 1 || partT < LIFTS || partT > WRONG.gone + 30) return;
  const u = Math.min(1, (partT - LIFTS) / 30);
  const ease = u * u * (3 - 2 * u);
  const x = BOWL_UP.from + (BOWL_UP.x - BOWL_UP.from) * ease;
  const y = FLOOR - 6 + (BOWL_UP.y + 24 - FLOOR + 6) * ease - upAgain(partT);
  put('bigbowl', frameAt(clip('bigbowl', 'full'), w.run.tick), x + (partT > WRONG.gone ? (partT % 4 < 2 ? 2 : -2) : 0), y, {
    rim: 0xb7e04a,
  });
}

/** She is at the stove, and then she is under the table. She stays there and has opinions. */
export function theCook(w: World, put: Put, clip: ClipOf): void {
  const { part, partT, tick } = w.run;
  if (part === 0 || (part === 1 && partT < WRONG.wall))
    return put('cook', frameAt(clip('cook', 'stand'), tick), POT + 50, FLOOR, { face: -1 });
  if (part === 1 && partT < WRONG.cook - 8) return;
  const talks = part === 1 && partT < WRONG.flip;
  const x = part === 1 && partT < WRONG.flip ? BOWL_UP.from + 88 : 362;
  // up from below, with the lid first
  const rise = talks ? Math.max(0, 20 - (partT - WRONG.cook + 8) * 3) : 0;
  put('cook', frameAt(clip('cook', 'hide'), talks ? tick : Math.floor(tick / 6)), x, FLOOR + rise, { face: -1 });
}

/** Noodles on the ground, all the way to wherever dinner went. By scene: from, to, how far apart. */
const TRAIL: Readonly<Record<number, readonly [number, number, number]>> = { 2: [190, 1180, 118], 4: [120, 1560, 132], 6: [470, 1460, 128], 7: [90, 700, 104] }; // prettier-ignore

export function trail(w: World, put: Put, clip: ClipOf): void {
  const { scene } = w.room;
  const { frames } = clip('noodles', 'loop');
  const lay = (x: number, y: number, n: number) => put('noodles', frames[n % 3] ?? 0, x, y + 4, { face: n % 2 ? -1 : 1 });
  if (scene === 1 && w.run.part > 1) for (let n = 0; n < 5; n++) lay(440 + n * 78, FLOOR, n);
  if (scene === 3)
    w.room.platforms.forEach((p, n) => {
      if (n % 3 === 1 && p.w < 200) lay(p.x + p.w * (n % 2 ? 0.35 : 0.65), p.y, n);
    });
  const way = TRAIL[scene ?? 0];
  if (way) for (let x = way[0], n = 0; x < way[1]; x += way[2] + ((n * 37) % 40), n++) lay(x, FLOOR, n);
}

/** The regulars of the Dandelion, on the wall over the stove. The last frame has nobody in it. */
const PHOTOS = [[232, 148, 0], [278, 144, 1], [326, 149, 2], [470, 146, 3], [532, 152, 4]] as const; // prettier-ignore
export function photos(put: Put, clip: ClipOf): void {
  for (const [x, y, n] of PHOTOS) put('photos', clip('photos', `p${n}`).frames[0] ?? 0, x, y);
}

/** What somebody has on their mind, in a picture. */
export function tales(w: World, put: Put, clip: ClipOf, left: number, width: number): void {
  const t = taleOf(w);
  // all of it in the picture, and nothing of it behind the pause button
  const x = t ? Math.max(left + 36, Math.min(left + width - (t.face > 0 ? 150 : 78), t.x)) : 0;
  if (t)
    put('tales', frameAt(clip('tales', t.clip), w.run.tick), x, t.y, {
      face: t.clip === 'flyer' || t.clip === 'champwants' ? 1 : t.face,
    });
  const tin = theTin(w);
  if (tin)
    put('tin', frameAt(clip('tin', 'loop'), w.run.tick), tin.x + tin.face * 20, tin.y - 12 - Math.min(10, (w.run.partT - tin.from) / 3));
}
export function tinLight(w: World, left: number, top: number): Light[] {
  const t = theTin(w);
  return t ? [{ x: t.x + t.face * 20 - left, y: t.y - 36 - top, radius: 84, power: 0.75, color: [1, 0.55, 0.22] }] : [];
}

/** ENDLESS RAMEN. ONE SMALL JOB. By scene: where one hangs, and if somebody has torn it off already. */
const FLYERS: Readonly<Record<number, readonly (readonly [number, number, 0 | 1])[]>> = {
  2: [[352, 150, 0]],
  4: [[250, 196, 0], [505, 60, 1], [1010, 196, 0], [1660, 196, 1]],
  6: [[92, 200, 0], [470, 196, 1], [905, 196, 0], [1536, 100, 0], [1704, 100, 1]],
  7: [[300, 176, 1]],
}; // prettier-ignore
export function flyers(w: World, put: Put, clip: ClipOf): void {
  for (const [x, y, torn] of FLYERS[w.room.scene ?? 0] ?? []) put('flyer', clip('flyer', torn ? 'torn' : 'on').frames[0] ?? 0, x, y);
}

/** 0 to 1: how blue it is over the stoop. Somebody has turned on a moon. */
export function blueAt(w: World): number {
  if (w.room.scene !== 7 || w.run.phase !== PHASE.done) return 0;
  const u = Math.max(0, Math.min(1, (w.run.t - BLUE.from) / (BLUE.full - BLUE.from)));
  // two flickers, like an old lamp, and then it stays
  return u > 0.12 && u < 0.2 ? 0.05 : u > 0.3 && u < 0.36 ? 0.1 : u;
}
/** The last of the fire from the old pot, carried here in a tin. Everybody sits around it. */
export function stoopEmber(w: World, put: Put, clip: ClipOf): void {
  put('ember', frameAt(clip('ember', 'at1'), w.run.tick), STEPS + 40, 197);
}
export function stoopLights(w: World, left: number, top: number, width: number): Light[] {
  if (w.room.scene !== 7) return [];
  const glow = 0.3 + 0.08 * Math.sin(w.run.tick * 0.13) * Math.sin(w.run.tick * 0.031);
  const ember: Light = { x: STEPS + 40 - left, y: 190 - top, radius: 62, power: glow, color: [1, 0.5, 0.2] };
  const u = blueAt(w);
  return u ? [{ x: width * 0.76, y: 58, radius: 300, power: 0.45 * u, color: [0.2, 0.45, 1] }, ember] : [ember];
}
