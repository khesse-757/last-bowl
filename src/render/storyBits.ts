import { FLOOR } from '../sim/rooms';
import { BOWL_UP, POT, WRONG } from '../sim/scenes/booth';
import type { Zone } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

const LIFTS = WRONG.gone - 34;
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
