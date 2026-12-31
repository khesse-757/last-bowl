import { FLOOR } from '../../sim/rooms';
import { gunsOf } from '../../sim/scenes/blue/guns';
import { clampsOf } from '../../sim/scenes/blue/inside';
import { BEAM, BOWL, END, EYE, GUNS, MOVES, POOL, RISES, rindAt, SHAFT, SLAM, UP } from '../../sim/scenes/blue/plan';
import { LAMPS } from '../../sim/scenes/blue/rises';
import { skyOf } from '../../sim/scenes/blue/weapons';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from '../blocks/flat';
import type { Light } from '../pipeline';
import { drawBeam } from './beams';
import { lowOf, share } from './moon';
import { standLight } from './stand';
import { grabDark, rush } from './ways';

const C = { ink: 0x120b2b, white: 0xffffff, gold: 0xffc145, pale: 0xfff0a8, red: 0xff2a3c } as const;

/** The street lamps, on their way out. */
export function lampPosts(to: Flat, w: World): void {
  if (w.room.scene !== 8 || w.run.part > STEP.climb) return;
  LAMPS.forEach((x, n) => {
    const { part, partT } = w.run;
    const left = part < STEP.rises ? 99 : part > STEP.rises ? 0 : RISES.lamps + n * RISES.each - partT;
    const on = left > 0 && !(left < 14 && left % 6 < 3);
    to.box(x - 2, 150, 5, FLOOR - 150, C.ink);
    to.box(x - 1, 150, 2, FLOOR - 150, 0x4a3a78);
    to.box(x - 8, 138, 17, 14, C.ink);
    to.box(x - 6, 140, 13, 10, on ? 0xffe27a : 0x2a2440);
    if (on) to.box(x - 3, 142, 7, 6, C.white);
    to.box(x - 10, 135, 21, 4, C.ink);
  });
}

/** Four corners of a ring on the ground that closes until it lands. */
function ring(to: Flat, x: number, half: number, left: number, tick: number): void {
  const wide = half + left * 150;
  for (const s of [-1, 1]) {
    to.box(x + s * wide - (s > 0 ? 14 : 0), FLOOR + 1, 14, 4, left < 0.2 && tick % 6 < 3 ? C.white : C.gold);
    to.box(x + s * wide - 2, FLOOR - 11, 4, 14, left < 0.2 && tick % 6 < 3 ? C.white : C.gold);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + tick * 0.02;
    to.box(x + Math.cos(a) * wide - 3, FLOOR + 4 + Math.sin(a) * 7, 7, 2, C.gold, 0.9);
  }
}

/** The sky is coming down. All of it is dark and red, and one wide column of gold light says where it will not. */
function shadow(to: Flat, w: World, left: number, width: number): void {
  const sky = skyOf(w);
  if (!sky || sky.t > SLAM.down + 10) return;
  const { tick } = w.run;
  const gone = 1 - share(sky.t, SLAM.down, SLAM.down + 10);
  // a first one starts from nothing, a later one is already `skip` steps old
  const comes = share(sky.t, 0, 24);
  const [from, end] = [sky.x - sky.w / 2, sky.x + sky.w / 2];
  const near = share(sky.t, SLAM.skip, SLAM.down);
  const beat = 0.5 + 0.5 * Math.sin(tick * (0.12 + near * 0.3));
  const dark = (0.42 + 0.16 * near) * comes * gone;
  for (const [x, wide] of [
    [left - 4, from - left + 4],
    [end, left + width - end + 4],
  ] as const) {
    if (wide <= 0) continue;
    to.box(x, -50, wide, 340, 0x1c0418, dark);
    to.box(x, -50, wide, 340, C.red, (0.07 + 0.13 * beat * near) * comes * gone);
  }
  // the column: wide steps of light, dust in it, and a floor that shines
  for (const [cut, a] of [
    [0, 0.13],
    [10, 0.12],
    [24, 0.12],
  ] as const)
    to.box(from + cut, -50, sky.w - cut * 2, FLOOR + 50, C.gold, a * comes * gone);
  for (const x of [from, end - 2]) to.box(x, -50, 2, FLOOR + 50, C.pale, 0.75 * comes * gone);
  for (let i = 0; i < 14; i++)
    to.box(from + 6 + ((i * 53) % Math.max(1, sky.w - 12)), ((tick * 0.7 + i * 41) % (FLOOR + 20)) - 20, 2, 2, C.pale, 0.8 * gone);
  to.box(from, FLOOR - 1, sky.w, 4, C.pale, comes * gone);
  ring(to, sky.x, sky.w / 2, share(SLAM.down - sky.t, 0, SLAM.down - SLAM.skip), tick);
  // over every head an arrow that says which way, or a tick when he is there
  for (const h of w.heroes) {
    if (!h.on) continue;
    const dx = sky.x - h.x;
    const y = h.y - 64;
    if (Math.abs(dx) < sky.w / 2 - 8) {
      for (let k = 0; k < 4; k++) to.box(h.x - 6 + k, y + k, 3, 3, 0x6dff9a);
      for (let k = 0; k < 8; k++) to.box(h.x - 2 + k, y + 3 - k, 3, 3, 0x6dff9a);
      continue;
    }
    const s = Math.sign(dx);
    const hop = (tick >> 2) % 5;
    for (const [grow, color] of [
      [2, C.ink],
      [0, C.gold],
    ] as const) {
      to.box(h.x + s * hop - 13 - grow, y - 3 - grow, 26 + grow * 2, 6 + grow * 2, color);
      for (let k = 0; k < 10 + grow; k++) to.box(h.x + s * (hop + 22 + grow - k * 1.4) - 1, y - k - grow * 0.5, 3, k * 2 + grow, color);
    }
  }
}

export function blueLight(to: Flat, w: World, left: number, width: number, lift: number): void {
  const { part, a } = w.run;
  rush(to, w, left, width, lift);
  const dark = grabDark(w);
  if (dark) to.box(left - 4, -50, width + 8, 340, C.ink, dark);
  shadow(to, w, left, width);
  for (const z of zonesOf(w, ZONE.beam)) drawBeam(to, w, z);
  if (part === STEP.stand) standLight(to, w, left, width);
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
    // its light grows with it
    const near = share(t, MOVES.sinks, RISES.there);
    add(MOVES.x + 96 * near, MOVES.y, 78 + 182 * near, 0.95 - 0.2 * near, glow);
  } else if (part === STEP.siege) {
    const low = lowOf(w);
    add(EYE.x, 128 + low, 250, 0.55, COLD);
    // warm light falls out of every hole
    GUNS.forEach((x, n) => !gunsOf(w).some((f) => f.tag === n + 1) && add(x, rindAt(x, low) + 20, 130, 0.75, GOLD));
    for (const s of [-1, 1]) add(EYE.x + s * 270, 110 + low, 170, 0.45, COLD);
  } else if (part === STEP.surface) add(380, 190 + UP, 300, 0.5, COLD);
  else if (part === STEP.fall) add(SHAFT.x, top + 120, 240, 0.35 + 0.5 * share(t, 40, 100), GOLD);
  else if (part >= STEP.inside) {
    if (part === STEP.inside && t < 70) add(SHAFT.x, Math.min(top + 120, 0), 240, 0.85 * (1 - share(t, 30, 70)), GOLD);
    add(BOWL.x, BOWL.y, 220, 0.85, GOLD);
    if (clampsOf(w).length < 4) add((POOL.from + POOL.to) / 2, FLOOR, 110, 0.6, [1, 0.5, 0.2]);
  }
  return out;
}
