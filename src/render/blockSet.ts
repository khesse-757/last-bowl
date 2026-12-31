import { FLOOR } from '../sim/rooms';
import { AFTER, PART } from '../sim/scenes/block';
import { CHAMP, MIDDLE, RING, theChamp, WAVE } from '../sim/scenes/champ';
import { HOLES, VENT } from '../sim/scenes/guards';
import { things, zonesOf } from '../sim/scenes/kit';
import { CHAMP_SEES } from '../sim/scenes/beats';
import { FOE, MODE, ZONE } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import type { Light } from './pipeline';

const WARM = [1, 0.66, 0.28] as const;
const WHITE = [1, 0.92, 0.74] as const;
/** Lamps that come on one by one, all the way to the ring. */
const LAMPS = [60, 290, 480, 700, 910, 1090, 1290, 1452] as const;
/** From where to where each machine keeps the lights off. */
const HOUSES = [
  { vent: VENT.guarded, x: 62, w: 366, lights: [130, 250, 370] },
  { vent: VENT.breathing, x: 542, w: 336, lights: [610, 720, 830] },
  { vent: VENT.legs, x: 992, w: 436, lights: [1070, 1210, 1350] },
] as const;

/** By machine: its pot, and the book it cooks from. */
const STOVES = [
  { vent: VENT.guarded, pot: 396, book: 300, y: 126 },
  { vent: VENT.breathing, pot: 806, book: 712, y: FLOOR },
  { vent: VENT.legs, pot: 1300, book: 1180, y: 126 },
] as const;

/** How long ago a lamp came on, or below nothing if it did not yet. In the dark they go on from where you are to where you should be. */
const since = (w: World, n: number): number => (w.run.part === PART.hunt ? 999 : w.run.part === PART.dark ? w.run.partT - 60 - n * 9 : 999);

/** Behind everybody: doors, manholes, lamps, and the far side of the ring. */
export function blockSet(w: World, put: Put, clip: ClipOf): void {
  for (const h of HOLES) {
    const busy = w.foes.some((f) => f.t < 24 && Math.abs(f.x - h.x) < 50 && Math.abs(f.y - h.y) < 60 && f.kind < FOE.lever);
    const sheet = h.y === FLOOR ? 'manhole' : 'frontdoor';
    put(sheet, clip(sheet, busy ? 'open' : 'shut').frames[0] ?? 0, h.x, h.y);
  }
  // this is a kitchen. Somebody is trying to cook
  for (const { vent, pot, book, y } of STOVES) {
    put('badpot', alive(w, vent) ? frameAt(clip('badpot', 'loop'), w.run.tick + pot) : (clip('badpot', 'spill').frames[0] ?? 0), pot, y);
    if (alive(w, vent)) put('cookbook', 0, book, y);
  }
  if (w.run.part === PART.friend && w.run.partT >= CHAMP_SEES.breaks) put('badpot', clip('badpot', 'spill').frames[0] ?? 0, w.run.c, FLOOR);
  LAMPS.forEach((x, n) => put('spot', clip('spot', since(w, n) > 0 ? 'on' : 'off').frames[0] ?? 0, x, FLOOR));
  if (w.run.part !== PART.hunt) ropes(w, put, clip, true);
}

/** Three ropes on each side of him. Afterwards there are none. */
function ropes(w: World, put: Put, clip: ClipOf, back: boolean): void {
  const lift = back ? 0 : 9;
  const f = theChamp(w);
  const swings = [...w.heroes.filter((h) => h.on), ...(f ? [f] : [])].some((o) => o.x < RING.from + 30 || o.x > RING.to - 30);
  if (!w.run.a && back)
    for (let x = RING.from; x < RING.to - 8; x += 48)
      put('ropes', frameAt(clip('ropes', swings ? 'wobble' : 'loop'), w.run.tick), x, FLOOR - 16 + lift, { alpha: 0.9 });
  for (const x of [RING.from - 6, RING.to + 6]) put('ringpost', clip('ringpost', back ? 'back' : 'front').frames[0] ?? 0, x, FLOOR + lift);
}

/** In front of everybody: the near posts, his shockwaves, the wall of gas, and the shower. */
export function blockFront(w: World, put: Put, clip: ClipOf): void {
  const { part, partT, tick } = w.run;
  if (part === PART.hunt) return;
  ropes(w, put, clip, false);
  for (const z of zonesOf(w, ZONE.hazard, WAVE))
    put('clapwave', frameAt(clip('clapwave', 'loop'), z.t), z.x, z.y + 2, { face: Math.sign(z.hp) || 1 });
  const f = theChamp(w);
  if (!f) return;
  if (f.bounces === CHAMP.gas && f.mode === MODE.act && f.t >= 10) {
    // it rolls out behind him until that half of the room is gone
    const far = (f.t - 9) * 26;
    const room = f.face > 0 ? f.x - RING.from : RING.to - f.x;
    for (let x = 40; x < Math.min(far, room + 30); x += 44)
      for (let y = 3; y >= 0; y--)
        // puffs in every other place, and none of them still
        put(
          'gaswall',
          frameAt(clip('gaswall', 'loop'), tick + x + y * 7),
          f.x - f.face * (x + (y % 2) * 22) + Math.sin(x * 2.3 + y * 4 + tick * 0.12) * 7,
          FLOOR - 28 - y * 46 + Math.sin(x * 1.7 + y * 2 + tick * 0.1) * 10,
          {
            alpha: f.t > 44 ? 1 - (f.t - 44) / 18 : 0.94,
          },
        );
  }
  if (part === PART.friend && partT > AFTER.shower - 20 && partT < AFTER.done - 60)
    put('shower', frameAt(clip('shower', 'loop'), tick), f.x, Math.min(FLOOR - 176, FLOOR - 300 + (partT - AFTER.shower + 20) * 7));
}

/** Broken machines give their street back: lamps on, windows warm. In the dark only the way to the ring is lit. */
export function blockLights(w: World, left: number, top: number, width: number): Light[] {
  const out: Light[] = [];
  const add = (x: number, y: number, radius: number, power: number, color: readonly [number, number, number]) => {
    if (x > left - radius && x < left + width + radius) out.push({ x: x - left, y: y - top, radius, power, color });
  };
  LAMPS.forEach((x, n) => {
    const on = since(w, n);
    if (on > 0) add(x, FLOOR - 92, on < 8 ? 190 : 130, w.run.part === PART.hunt ? 0.4 : 0.85, WARM);
  });
  if (w.run.part === PART.hunt)
    for (const h of HOUSES) if (!alive(w, h.vent)) for (const x of h.lights) for (const y of [106, 160, 214]) add(x, y, 84, 0.42, WARM);
  if (w.run.part >= PART.dark)
    for (const x of [MIDDLE - 170, MIDDLE, MIDDLE + 170]) add(x, 120, 170, w.run.part === PART.dark ? 0.5 : 0.72, WHITE);
  return out;
}

const alive = (w: World, vent: number): boolean => things(w, FOE.vent).some((f) => f.tag === vent);
/** Three machines smoke more than two. */
export const smoke = (w: World): number => (w.run.part === PART.hunt ? ([0.12, 0.46, 0.6, 0.72][things(w, FOE.vent).length] ?? 0) : 0);

type Box = (x: number, y: number, wide: number, high: number, color: number, alpha: number) => void;
/** Houses whose machine still runs are green and dim. This goes behind the crew. */
export function blockGloom(w: World, box: Box, top: number): void {
  if (w.run.part === PART.hunt) for (const h of HOUSES) if (alive(w, h.vent)) box(h.x, top - 4, h.w, FLOOR - top + 4, 0x1c2a3c, 0.42);
}

/** When the third one breaks, everything goes out. */
export function blockDark(w: World, box: Box, left: number, top: number, width: number): void {
  const { part, partT } = w.run;
  const out = part === PART.hunt && !things(w, FOE.vent).length ? w.run.d / 70 : 0;
  const dark =
    part === PART.dark
      ? Math.max(0.62 - Math.max(0, partT - 200) / 900, 0.4)
      : part === PART.match
        ? Math.max(0, 0.4 - partT / 160)
        : out > 0.6
          ? 0.3
          : 0;
  if (dark) box(left - 4, top - 4, width + 8, 290, 0x0a0618, dark);
}
