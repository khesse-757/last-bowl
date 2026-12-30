import type { Platform } from '../rooms';
import { FOE } from '../state';

/** Every floor of the building, 0 at the bottom. All numbers in here are floors, so the whole climb can be read like a ladder. */
export const FLOORS = 66;
export const floorY = (n: number): number => 182 - n * 52;
export const ROOF = floorY(FLOORS);
/** Where each mood begins: a sprint, long leaps, a building that is in the way, and the roof. */
export const MOODS = [0, 22, 44, FLOORS] as const;
/** The roof is narrower than the building. Off its edge there is only one thing. */
export const ROOF_AT = { x: 42, w: 406 } as const;

const at = (n: number, x: number, w: number, look = 'metal'): Platform => ({ x, y: floorY(n), w, look });
const zig = (n: number): Platform => at(n, [60, 196, 320, 196][n % 4]!, [110, 90, 110, 90][n % 4]!);

/** Floors where nobody gets through until something breaks, and where the crates are wedged in. */
export const GRATES: readonly { n: number; crates: readonly number[]; gold?: number }[] = [
  { n: 48, crates: [130, 245, 360] },
  { n: 54, crates: [100, 390], gold: 245 },
  { n: 60, crates: [110, 245, 380] },
];
const barred = GRATES.map((g) => g.n);

/** A sprint: stairs that go left and right. In the middle of it they fork, and the right side pays. */
const SPRINT = Array.from({ length: 22 }, (_, n) => n).flatMap((n) => {
  if (n >= 9 && n <= 14) return [at(n, n % 2 ? 30 : 120, 96)];
  return [zig(n)];
});
/** Long leaps: ledges on the far left and the far right. What hangs between them moves. */
const LEAPS = Array.from({ length: 22 }, (_, i) => i + 22).flatMap((n) => {
  // three landings go all the way across, so a missed leap can be a scare and not always a bowl
  if (n === 22 || n === 28 || n === 38) return [at(n, 40, 410)];
  if (n === 33) return [at(n, 0, 130), at(n, 360, 130)];
  return n % 4 === 0 ? [at(n, 0, 130)] : n % 4 === 2 ? [at(n, 360, 130)] : [];
});
/** The building pushes back: short steps between floors that are nailed shut. */
const BLOCKED = Array.from({ length: 22 }, (_, i) => i + 44).flatMap((n) => {
  if (n === 44 || barred.includes(n) || barred.includes(n + 1)) return [at(n, 0, 490)];
  return n % 2 ? [at(n, 30, 130), at(n, 330, 130)] : [at(n, 180, 130)];
});
export const ESCAPE_PLATFORMS: readonly Platform[] = [
  { x: 0, y: 234, w: 490, look: 'brick' },
  ...SPRINT,
  ...LEAPS,
  ...BLOCKED,
  { x: ROOF_AT.x, y: ROOF, w: ROOF_AT.w, look: 'brick' },
];

export const LOOKS = ['flat', 'shutter', 'balcony'] as const;
/** A thing that is not there until somebody gets close, so a snapshot only ever holds a few of them. */
export type Fixture =
  | { n: number; is: 'door'; x: number; look: number; kind?: number; twice?: boolean; dir?: number }
  | { n: number; is: 'crumble' | 'line'; x: number; w: number }
  | { n: number; is: 'sign' | 'washers'; x: number; far: number }
  | { n: number; is: 'awning' | 'fan'; x: number }
  | { n: number; is: 'swirls'; x: number; count: number }
  | { n: number; is: 'gold'; x: number; bowl?: boolean };

const { sock, cologne, bug, raccoon, can, duster } = FOE;
const door = (n: number, x: number, kind: number, twice = false): Fixture => ({ n, is: 'door', x, look: 0, kind, twice, dir: x < 245 ? 1 : -1 }); // prettier-ignore
const shutter = (n: number, x: number): Fixture => ({ n, is: 'door', x, look: 1, dir: x < 245 ? 1 : -1 });

const list: Fixture[] = [
  // the sprint
  { n: 1, is: 'awning', x: 440 }, { n: 2, is: 'swirls', x: 400, count: 4 }, door(3, 262, sock, true), { n: 4, is: 'fan', x: 450 },
  { n: 5, is: 'awning', x: 36 }, door(6, 430, sock, true), { n: 7, is: 'swirls', x: 30, count: 4 }, shutter(8, 60),
  // the fork: stairs on the left, and on the right a ladder of old ledges with something golden at the end
  { n: 9, is: 'crumble', x: 330, w: 64 }, { n: 10, is: 'crumble', x: 420, w: 64 }, { n: 10, is: 'swirls', x: 396, count: 4 },
  { n: 11, is: 'crumble', x: 330, w: 64 }, { n: 12, is: 'crumble', x: 420, w: 64 }, { n: 12, is: 'swirls', x: 396, count: 4 },
  { n: 13, is: 'crumble', x: 340, w: 64 }, { n: 14, is: 'crumble', x: 430, w: 64 }, { n: 14, is: 'gold', x: 436 },
  door(11, 60, sock), door(13, 56, bug), door(16, 90, raccoon), { n: 17, is: 'awning', x: 36 }, shutter(18, 380), door(20, 60, sock, true), { n: 20, is: 'fan', x: 450 },
  // the leaps
  { n: 23, is: 'sign', x: 245, far: 66 }, { n: 25, is: 'sign', x: 245, far: 66 }, { n: 27, is: 'washers', x: 245, far: 76 }, { n: 29, is: 'line', x: 245, w: 150 },
  { n: 31, is: 'sign', x: 245, far: 66 }, { n: 25, is: 'swirls', x: 218, count: 4 }, { n: 29, is: 'swirls', x: 218, count: 4 },
  door(24, 50, sock), door(26, 440, bug), door(28, 50, raccoon), door(30, 440, sock, true), door(32, 50, cologne),
  // the second fork: the washers take their time on the left, the right crumbles and hides a bowl
  { n: 34, is: 'washers', x: 130, far: 50 }, { n: 35, is: 'washers', x: 170, far: 80 }, { n: 34, is: 'crumble', x: 390, w: 60 }, { n: 35, is: 'crumble', x: 440, w: 60 },
  { n: 36, is: 'crumble', x: 370, w: 60 }, { n: 37, is: 'crumble', x: 330, w: 60 }, { n: 37, is: 'gold', x: 330, bowl: true }, { n: 37, is: 'sign', x: 200, far: 90 },
  { n: 39, is: 'sign', x: 245, far: 66 }, { n: 41, is: 'line', x: 245, w: 150 }, { n: 43, is: 'sign', x: 245, far: 66 }, { n: 39, is: 'swirls', x: 218, count: 4 },
  door(36, 50, duster), door(38, 440, bug), door(40, 50, raccoon), shutter(42, 440),
  // the part where the building is in the way
  door(45, 60, can), door(46, 245, sock, true), { n: 49, is: 'awning', x: 40 }, door(50, 245, raccoon), shutter(51, 95), door(52, 245, can),
  { n: 55, is: 'awning', x: 450 }, door(55, 95, bug), door(56, 245, sock, true), shutter(57, 395), door(58, 245, can), door(61, 395, raccoon), shutter(62, 245),
  { n: 63, is: 'swirls', x: 60, count: 4 }, door(63, 395, sock, true),
]; // prettier-ignore
/** In the order the climb meets them. */
export const FIXTURES: readonly Fixture[] = list.sort((a, b) => a.n - b.n);
