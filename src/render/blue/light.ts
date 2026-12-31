import { FLOOR } from '../../sim/rooms';
import { isUp, wokIn } from '../../sim/scenes/blue/beam';
import { gunsOf } from '../../sim/scenes/blue/guns';
import { clampsOf } from '../../sim/scenes/blue/inside';
import { BEAM, BOWL, END, GUNS, MOVES, POOL, RISES, rindAt, SLAM, WOK } from '../../sim/scenes/blue/plan';
import { LAMPS } from '../../sim/scenes/blue/rises';
import { skyOf } from '../../sim/scenes/blue/weapons';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE, type Zone } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from '../blocks/flat';
import type { Light } from '../pipeline';
import { EYE, lowOf, share } from './moon';

const C = { ink: 0x120b2b, white: 0xffffff, ice: 0xb4dcff, blue: 0x3f6bff, gold: 0xffc145, pale: 0xfff0a8, red: 0xff2a3c } as const;

/** The street lamps, on their way out. */
export function lampPosts(to: Flat, w: World): void {
  if (w.run.part !== STEP.rises) return;
  LAMPS.forEach((x, n) => {
    const left = RISES.lamps + n * RISES.each - w.run.partT;
    const on = left > 0 && !(left < 14 && left % 6 < 3);
    to.box(x - 2, 150, 5, FLOOR - 150, C.ink);
    to.box(x - 1, 150, 2, FLOOR - 150, 0x4a3a78);
    to.box(x - 8, 138, 17, 14, C.ink);
    to.box(x - 6, 140, 13, 10, on ? 0xffe27a : 0x2a2440);
    if (on) to.box(x - 3, 142, 7, 6, C.white);
    to.box(x - 10, 135, 21, 4, C.ink);
  });
}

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

/** The line of a beam: thin and red, then blinking, then as wide as a door. */
function beam(to: Flat, w: World, z: Zone): void {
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
  const u = share(z.t, z.life - 10, z.life);
  const wide = 24 * (1 - u) + (tick % 4);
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

/** The shadow of the moon on its way down. One spot stays bright, and it says so. */
function shadow(to: Flat, w: World, left: number, width: number): void {
  const sky = skyOf(w);
  if (!sky || sky.t > SLAM.down + 10) return;
  const { tick } = w.run;
  const a = (0.12 + 0.4 * share(sky.t, 0, SLAM.warn)) * (1 - share(sky.t, SLAM.down, SLAM.down + 10));
  const [from, end] = [sky.x - sky.w / 2, sky.x + sky.w / 2];
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const edge = i * 7;
    to.box(left - 4, -50, from - edge - left + 4, 340, C.ink, a / steps);
    to.box(end + edge, -50, left + width - end - edge + 8, 340, C.ink, a / steps);
  }
  to.box(from, 100, sky.w, FLOOR - 100, C.pale, 0.12 + 0.05 * Math.sin(tick * 0.2));
  to.box(from, FLOOR - 1, sky.w, 3, C.pale, 0.9);
  // arrows that walk into it from both sides
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = (s < 0 ? from : end) + s * (16 + i * 16 - ((tick >> 1) % 16));
      for (let k = 0; k < 5; k++) to.box(x + s * k, FLOOR + 5 - k, 2, 1 + k * 2, C.gold, 1 - i * 0.22);
    }
}

export function blueLight(to: Flat, w: World, left: number, width: number): void {
  const { part, a } = w.run;
  shadow(to, w, left, width);
  for (const z of zonesOf(w, ZONE.beam)) beam(to, w, z);
  if (part !== STEP.last || !a) return;
  // everything goes quiet and dark blue, and then it is only light
  if (a > END.out)
    to.box(left - 4, -50, width + 8, 340, C.ink, 0.45 * share(a, END.out, END.out + 20) * (1 - share(a, END.quiet, END.quiet + 20)));
  if (a > END.quiet) {
    const u = share(a, END.quiet, END.light - 14);
    for (let i = 0; i < 5; i++) to.disc(BOWL.x, 116, u * u * (460 - i * 70), i > 2 ? C.white : C.pale, 0.3 + i * 0.16);
    if (u > 0.8) to.box(left - 4, -50, width + 8, 340, C.white, share(u, 0.8, 1));
  }
}

const PALE = [1, 0.95, 0.8] as const;
const SLIME = [0.75, 1, 0.3] as const;
const COLD = [0.5, 0.72, 1] as const;
const GOLD = [1, 0.74, 0.3] as const;
const RED = [1, 0.25, 0.25] as const;
/** The lights of a fight against a light. Biggest first, because a small phone only gets four. */
export function blueLights(w: World, left: number, top: number): Light[] {
  const { part, partT: t } = w.run;
  const out: Light[] = [];
  const add = (x: number, y: number, radius: number, power: number, color: readonly [number, number, number]): void =>
    void out.push({ x: x - left, y: y - top, radius, power, color });
  for (const z of zonesOf(w, ZONE.beam)) {
    if (z.t >= BEAM.fires) add(z.w, z.h - 10, 170, 1, z.hp ? GOLD : COLD);
    else add(z.x, z.y, 70, 0.6, RED);
  }
  if (part === STEP.rises) {
    LAMPS.forEach((x, n) => t < RISES.lamps + n * RISES.each && add(x, 150, 92, 0.6, GOLD));
    // the small moon over the shops: pale, then green, then cold
    const glow = t < MOVES.green ? PALE : t < MOVES.blue ? SLIME : COLD;
    if (t < MOVES.gone) add(MOVES.x, MOVES.y, 78, 0.95 * (1 - share(t, MOVES.sinks, MOVES.gone)), glow);
    if (t > RISES.curve) add(380, 90, 260, 0.75 * share(t, RISES.curve, RISES.there), COLD);
  } else if (part === STEP.siege) {
    const low = lowOf(w);
    add(EYE.x, 128 + low, 250, 0.55, COLD);
    // warm light falls out of every hole
    GUNS.forEach((x, n) => !gunsOf(w).some((f) => f.tag === n + 1) && add(x, rindAt(x, low) + 20, 130, 0.75, GOLD));
    for (const s of [-1, 1]) add(EYE.x + s * 270, 110 + low, 170, 0.45, COLD);
  } else if (part === STEP.surface) add(380, 190, 300, 0.5, COLD);
  else if (part >= STEP.inside) {
    add(BOWL.x, BOWL.y, 220, 0.85, GOLD);
    if (clampsOf(w).length < 4) add((POOL.from + POOL.to) / 2, FLOOR, 110, 0.6, [1, 0.5, 0.2]);
  }
  return out;
}
