import { clashOf } from '../../sim/scenes/blue/turning';
import { isUp, wokIn } from '../../sim/scenes/blue/beam';
import { gunsOf } from '../../sim/scenes/blue/guns';
import { BACK, BEAM, WOK } from '../../sim/scenes/blue/plan';
import type { Zone } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from '../blocks/flat';
import { share } from './moon';

const C = { white: 0xffffff, blue: 0x3f6bff, sky: 0x8fd8ff, gold: 0xffc145, pale: 0xfff0a8, red: 0xff2a3c } as const;
/** Everybody turns it in his own color: the edge, the body and the heart of it. */
const HUES: Readonly<Record<number, readonly [number, number, number]>> = {
  [BACK.bat]: [0xb8481c, 0xff7a2f, 0xffe0a0],
  [BACK.push]: [0x5a2ab8, 0xa066ff, 0xf0d8ff],
  [BACK.punt]: [0xa01c38, 0xff3b4e, 0xffd0b0],
  [BACK.card]: [0x1c7a44, 0x3bd671, 0xd8ffe0],
  [BACK.wild]: [0xa01c38, 0xff2a3c, 0xffffff],
};

/** A thick line with a clean edge, whatever its slope. */
function band(to: Flat, x0: number, y0: number, x1: number, y1: number, size: number, color: number, alpha = 1): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const steep = Math.abs(dy) > Math.abs(dx);
  const far = Math.round(Math.abs(steep ? dy : dx));
  const thick = (size * Math.hypot(dx, dy)) / Math.max(1, far);
  for (let i = 0; i < far; i++) {
    const [x, y] = [x0 + (dx * i) / far, y0 + (dy * i) / far];
    if (steep) to.box(x - thick / 2, y, thick, 1, color, alpha);
    else to.box(x, y - thick / 2, 1, thick, color, alpha);
  }
}

type Hue = readonly [number, number, number];
function ray(to: Flat, x0: number, y0: number, x1: number, y1: number, wide: number, [edge, body, heart]: Hue): void {
  band(to, x0, y0, x1, y1, wide + 6, edge, 0.8);
  band(to, x0, y0, x1, y1, wide, body);
  band(to, x0, y0, x1, y1, wide * 0.45, heart);
}
/** A round flash with sparks that fly off it. */
function flare(to: Flat, tick: number, x: number, y: number, size: number, [, body, heart]: Hue): void {
  to.disc(x, y, size, body);
  to.disc(x, y, size * 0.62, heart);
  to.disc(x, y, size * 0.34, C.white);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.52 + tick * 0.23;
    const r = size * 0.9 + ((tick * 4 + i * 17) % 30);
    to.box(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 3, i % 2 ? C.white : body);
  }
}

/** On its way home, and faster than it came. A card makes three of it. A wild one has nobody at the end of it. */
function turned(to: Flat, w: World, z: Zone, wide: number): void {
  const { tick } = w.run;
  const hue = HUES[z.hp] ?? HUES[BACK.bat]!;
  if (z.hp === BACK.wild) {
    ray(to, z.x, z.y, z.w, z.h, wide * 0.8, hue);
    return flare(to, tick, z.w, z.h, wide * 0.8, hue);
  }
  const t = z.t - BEAM.fires;
  const out = Math.min(1, (t + 2) / 9);
  const home = { x: z.x, y: z.y };
  const others = gunsOf(w).filter((f) => f.tag !== z.owner).slice(0, 2).map((f) => ({ x: f.x, y: f.y - 14 })); // prettier-ignore
  const ends = z.hp === BACK.card ? [home, ...(others.length === 2 ? others : [{ x: z.x - 130, y: z.y - 20 }, { x: z.x + 130, y: z.y - 20 }])] : [home]; // prettier-ignore
  for (const e of ends) {
    const [x, y] = [z.w + (e.x - z.w) * out, z.h + (e.y - z.h) * out];
    ray(to, z.w, z.h, x, y, ends.length > 1 ? wide * 0.6 : wide * 1.15, hue);
    flare(to, tick, x, y, wide * (out === 1 ? 1.05 : 0.7), hue);
  }
  flare(to, tick + 5, z.w, z.h, wide * 0.72, hue);
  // the ball rides up on it, and the card stays in his hand
  if (z.hp === BACK.punt) to.disc(z.w + (home.x - z.w) * out, z.h + (home.y - z.h) * out, 9, C.white);
  if (z.hp === BACK.card) {
    to.box(z.w - 7, z.h - 10, 14, 20, 0x120b2b);
    to.box(z.w - 5, z.h - 8, 10, 16, C.white);
    to.box(z.w - 2, z.h - 3, 4, 6, 0x3bd671);
  }
}

/** Violet against blue, and where they meet it is too bright to look at. */
function pushing(to: Flat, w: World, z: Zone, c: Zone): void {
  const { tick } = w.run;
  const u = 0.12 + (Math.max(0, Math.min(100, c.w)) / 100) * 0.8;
  const shake = Math.sin(tick * 1.9) * 2;
  const [x, y] = [c.x + (z.x - c.x) * u + shake, c.y + (z.y - c.y) * u];
  const wide = 20 + (tick % 5);
  ray(to, z.x, z.y, x, y, wide, [C.blue, C.sky, C.white]);
  ray(to, c.x, c.y, x, y, wide, HUES[BACK.push]!);
  flare(to, tick, x, y, 24 + (tick % 3) * 4, HUES[BACK.push]!);
  flare(to, tick, c.x, c.y, 13, HUES[BACK.push]!);
}

/** The line of a beam: thin and red, then blinking, then as wide as a door. */
export function drawBeam(to: Flat, w: World, z: Zone): void {
  const { tick } = w.run;
  const wok = wokIn(w, z, z.t >= BEAM.fires);
  if (z.t < BEAM.fires) {
    const locked = z.t >= BEAM.follows;
    if (!locked || tick % 8 < 5) to.line(z.x, z.y, z.w, z.h, locked ? 2 : 1, C.red, 0.95);
    const r = locked ? 13 : 20 - share(z.t, 0, BEAM.follows) * 6;
    for (const s of [-1, 1]) {
      to.box(z.w + s * r - (s > 0 ? 6 : 0), z.h - 1, 6, 3, C.red);
      to.box(z.w + s * r - 1, z.h - 5, 2, 5, C.red);
    }
    // where the wok would send it: gold, and running back up
    if (wok) {
      const [x, y] = [wok.x, wok.y - WOK.high];
      const n = Math.ceil(Math.hypot(z.x - x, z.y - y) / 12);
      for (let i = 0; i < n; i++) {
        const u = (i + ((tick / 7) % 1)) / n;
        const size = isUp(wok) ? 4 : 2;
        to.box(x + (z.x - x) * u - size / 2, y + (z.y - y) * u - size / 2, size, size, C.gold);
      }
    }
    return;
  }
  const push = clashOf(w, z);
  if (push) return pushing(to, w, z, push);
  const u = share(z.t, z.life - 10, z.life);
  const wide = 24 * (1 - u) + (tick % 4);
  if (z.hp > BACK.wok) return turned(to, w, z, wide);
  const [x, y] = wok ? [wok.x, wok.y - WOK.high] : [z.w, z.h];
  if (wok && z.hp) {
    band(to, z.x, z.y, x, y, wide + 6, 0xd8862a, 0.8);
    band(to, z.x, z.y, x, y, wide, C.gold);
    band(to, z.x, z.y, x, y, wide * 0.5, C.pale);
    to.disc(z.x, z.y, wide * 1.1, C.gold);
    to.disc(z.x, z.y, wide * 0.7, C.white);
  } else {
    band(to, z.x, z.y, x, y, wide + 6, C.blue, 0.75);
    band(to, z.x, z.y, x, y, wide, 0x8fd8ff);
    band(to, z.x, z.y, x, y, wide * 0.45, C.white);
  }
  to.disc(x, y, wide * 0.9, wok ? C.pale : 0x8fd8ff);
  to.disc(x, y, wide * 0.55, C.white);
  for (let i = 0; i < 10; i++) {
    const a = i * 0.63 + tick * 0.21;
    const r = wide * 0.8 + ((tick * 3 + i * 17) % 26);
    to.box(x + Math.cos(a) * r, y - Math.abs(Math.sin(a)) * r, 3, 3, i % 2 ? C.white : wok ? C.gold : 0x8fd8ff);
  }
}
