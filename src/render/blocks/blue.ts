import { FLOOR } from '../../sim/rooms';
import { isUp, wokIn, woksOf } from '../../sim/scenes/blue/beam';
import { gunsOf, holeOf } from '../../sim/scenes/blue/guns';
import { clampsOf, EYES, isOpen } from '../../sim/scenes/blue/inside';
import { BEAM, BOWL, END, KIND, OWN, POOL, RISES, rindAt, ROOM, RUN, SLAM, WOK } from '../../sim/scenes/blue/plan';
import { LAMPS } from '../../sim/scenes/blue/rises';
import { curve, pits } from '../../sim/scenes/blue/surface';
import { skyOf } from '../../sim/scenes/blue/weapons';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from './flat';

const C = {
  ink: 0x120b2b,
  deep: 0x18205c,
  blue: 0x2c3c94,
  mid: 0x5a86dc,
  pale: 0xa8d4ff,
  white: 0xf0faff,
  mold: 0x3f8a94,
  gold: 0xffc145,
  red: 0xff2a3c,
} as const;
const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const isBlue = (w: World): boolean => w.room.scene === 8 && w.run.part >= STEP.rises && w.run.part <= STEP.last;

/** How far down the moon hangs: on its way up behind the roofs, over the street, or on top of it. */
export function lowOf(w: World): number {
  const { part, partT: t, b } = w.run;
  if (part === STEP.breath) return -t * 0.4;
  return part === STEP.siege ? b : 0;
}

/** Everything behind the crew. Plain shapes for now. */
export function blueUnder(to: Flat, w: World, left: number, width: number): void {
  const { part, partT: t, tick } = w.run;
  if (part === STEP.rises) lamps(to, t);
  if (part === STEP.siege || part === STEP.rises || part === STEP.breath) moon(to, w, left, width);
  if (part === STEP.surface) ground(to, w, left, width);
  if (part === STEP.inside || part === STEP.deeper || part === STEP.last) room(to, w, left, width);
  for (const z of zonesOf(w, ZONE.plat)) {
    if (z.owner >= OWN.slab && z.owner < OWN.hole && part === STEP.siege)
      to.block(z.x - Math.abs(z.w) / 2, z.y, Math.abs(z.w), 12, C.mid, C.pale);
    if (z.owner === OWN.hole && !z.hp) to.block(z.x + z.w / 2, z.y, -z.w, 12, C.mid, C.pale);
    if (z.owner >= OWN.chin && z.owner <= OWN.shelf) to.block(z.x - z.w / 2, z.y, z.w, 10, C.gold, 0xffe27a);
  }
  const hole = holeOf(w) as { x: number; h?: number } | undefined;
  if (hole) to.box(hole.x - (hole.h ?? 0) / 2, FLOOR - 1, hole.h ?? 0, 60, C.ink);
  for (const f of woksOf(w)) {
    to.box(f.x - 2, f.y - 14, 4, 14, 0x6a5a80);
    if (isUp(f)) {
      to.disc(f.x, f.y - WOK.high, 17, 0x2a2440);
      to.disc(f.x, f.y - WOK.high, 13, f.tag ? C.gold : 0x8f86b0);
    } else to.box(f.x - 18, f.y - 18, 36, 6, f.tag ? C.gold : 0x8f86b0);
  }
  void tick;
}

function lamps(to: Flat, t: number): void {
  LAMPS.forEach((x, n) => {
    const on = t < RISES.lamps + n * RISES.each;
    to.box(x - 1, 150, 3, FLOOR - 150, C.ink);
    to.disc(x, 148, 6, on ? 0xffe27a : 0x2a2440);
  });
}

/** Where the roofs end, seen from the street. Whatever rises behind them starts here. */
const SKYLINE = 112;
/** It comes up behind the roofs, and it does not stop coming. First its upper edge, then nothing but it, then its lower edge. */
function rising(to: Flat, w: World, left: number, width: number): void {
  const t = w.run.partT;
  const u = share(t, RISES.curve, RISES.there - 40);
  const top = 150 - 220 * u * u * (3 - 2 * u);
  const lifts = share(t, RISES.there - 60, RISES.there + 10);
  for (let x = Math.floor(left / 4) * 4; x < left + width + 4; x += 4) {
    const from = top + ((x - 380) / 380) ** 2 * 90;
    const to_ = Math.min(SKYLINE, rindAt(x, 30 * (1 - lifts)));
    if (from >= to_) continue;
    to.box(x, from, 4, to_ - from, C.blue);
    to.box(x, from, 4, Math.min(8, to_ - from), C.pale);
    to.box(x, from + 8, 4, Math.max(0, Math.min(8, to_ - from - 8)), C.mid);
    if (lifts > 0) to.box(x, to_ - 8, 4, 8, C.pale, lifts);
  }
}

function moon(to: Flat, w: World, left: number, width: number): void {
  if (w.run.part === STEP.rises && w.run.partT < RISES.there + 10) return rising(to, w, left, width);
  const low = lowOf(w);
  const sky = skyOf(w);
  const down = sky && sky.t >= SLAM.warn && sky.t < SLAM.up ? sky : undefined;
  for (let x = Math.floor(left / 4) * 4; x < left + width + 4; x += 4) {
    // the bright gap stays free
    const y = down && Math.abs(x - down.x) < down.w / 2 ? Math.min(rindAt(x, low), 96) : rindAt(x, low);
    to.box(x, -40, 4, y + 40, C.blue);
    to.box(x, y - 16, 4, 8, C.mid);
    to.box(x, y - 8, 4, 8, C.pale);
  }
  const t = w.run.partT;
  if (w.run.part === STEP.rises && t > RISES.opens)
    eye(
      to,
      380,
      EYE_AT + low,
      24 * share(t, RISES.opens, RISES.opens + 14),
      t < RISES.finds ? Math.sin((t - RISES.looks) * 0.07) * 14 : aimX(w, 380),
    );
  if (w.run.part === STEP.siege) eye(to, 380, EYE_AT + low, 24, aimX(w, 380));
  for (const f of gunsOf(w)) {
    const hot = zonesOf(w, ZONE.beam, f.tag)[0];
    to.disc(f.x, f.y - 14, 24, C.ink);
    to.disc(f.x, f.y - 14, 20, hot ? (w.run.tick % 8 < 4 ? C.red : 0xff8a6a) : C.deep);
    to.disc(f.x, f.y - 14, 9, f.flash ? C.white : 0x7fd0ff);
    for (let n = 0; n < Math.ceil((1 - f.hp / f.max) * 5); n++) to.line(f.x - 20 + n * 9, f.y - 30, f.x - 12 + n * 9, f.y - 2, 2, C.white);
  }
}
/** Its one eye, in the middle of the picture and never under the words. */
const EYE_AT = 66;
const aimX = (w: World, x: number): number => Math.max(-14, Math.min(14, ((w.heroes.find((h) => h.on)?.x ?? x) - x) / 18));
function eye(to: Flat, x: number, y: number, r: number, look: number): void {
  to.disc(x, y, r + 5, C.ink);
  to.disc(x, y, r, 0xfff8a8);
  to.disc(x + look, y + r * 0.2, r * 0.42, C.red);
}

function ground(to: Flat, w: World, left: number, width: number): void {
  to.box(left - 4, -40, width + 8, 330, 0x0c0a26);
  for (let i = 0; i < 60; i++)
    to.box(left + ((((i * 97 - w.run.a * 0.1) % width) + width) % width), (i * 53) % 190, 1 + (i % 3 ? 0 : 1), 1, 0xd6cbff, 0.8);
  for (let x = Math.floor(left / 4) * 4; x < left + width + 4; x += 4) {
    const y = curve(x);
    const pit = pits(w).find((z) => Math.abs(x + 2 - z.x) < z.w / 2);
    to.box(x, y, 4, 90, pit ? (pit.owner ? 0x4a0c1c : C.ink) : C.blue);
    if (!pit) to.box(x, y, 4, 5, Math.floor((x + w.run.a) / 24) & 1 ? C.pale : C.mid);
  }
  for (const f of gunsOf(w)) {
    to.disc(f.x, f.y - 13, 15, C.ink);
    to.disc(f.x, f.y - 13, 12, f.mode ? C.red : C.deep);
  }
  if (w.run.partT > RUN.long) to.box(left, 20, width, 3, C.red, w.run.tick % 16 < 8 ? 0.7 : 0);
}

function room(to: Flat, w: World, left: number, width: number): void {
  const n = 4 - clampsOf(w).length;
  const [from, end] = n > 1 ? ROOM.tight : ROOM.wide;
  to.box(left - 4, -40, width + 8, 330, 0x7a3e14);
  for (let i = 0; i < 26; i++) to.disc(left + ((i * 131) % (width + 60)) - 30, (i * 67) % 210, 8 + ((i * 5) % 14), 0x5c2c10);
  // the face, as tall as the room
  to.disc(BOWL.x, 100, 118, 0x2c3c94);
  for (const e of EYES) eye(to, e.x, e.y, 26, aimX(w, e.x));
  to.disc(BOWL.x, 176, 40, C.ink);
  to.box(BOWL.x - 24, -40, 48, FLOOR + 40, C.gold, 0.35);
  to.box(from - 80, -40, 80, 330, 0xeda62c);
  to.box(end, -40, 80, 330, 0xeda62c);
  to.box(left - 4, FLOOR, width + 8, 60, 0xeda62c);
  if (n > 0) to.box(POOL.from, FLOOR - 2, POOL.to - POOL.from, 8, w.run.tick % 20 < 10 ? 0xff8a2f : 0xffb52c);
  for (const f of clampsOf(w)) {
    const on = isOpen(w, f);
    to.line(BOWL.x, BOWL.y, f.x, f.y - 14, 5, on ? 0xffe88f : 0xb0842c);
    to.block(f.x - 13, f.y - 28, 26, 24, f.flash ? C.white : on ? C.red : 0x5a4a60, on ? C.gold : 0x8f86b0);
  }
  to.block(BOWL.x - 22, BOWL.y - 12, 44, 22, 0xe5384f, C.white);
  void KIND;
}

/** Everything in front of the crew: lines, light, fog and shadow. */
export function blueOver(to: Flat, w: World, left: number, width: number): void {
  const { tick, part } = w.run;
  const sky = skyOf(w);
  if (sky && sky.t < SLAM.down) {
    const a = 0.2 + 0.45 * share(sky.t, 0, SLAM.warn);
    const [from, end] = [sky.x - sky.w / 2, sky.x + sky.w / 2];
    to.box(left - 4, FLOOR - 4, from - left + 4, 8, C.ink, a + 0.2);
    to.box(end, FLOOR - 4, left + width - end + 8, 8, C.ink, a + 0.2);
    to.box(left - 4, -40, from - left + 4, 330, C.ink, a * 0.6);
    to.box(end, -40, left + width - end + 8, 330, C.ink, a * 0.6);
    to.box(from, FLOOR - 2, sky.w, 3, C.gold, tick % 10 < 5 ? 1 : 0.4);
  }
  for (const z of zonesOf(w, ZONE.mold)) {
    const on = z.t > (z.owner ? 0 : 40);
    for (let i = 0; i < z.w / 11; i++)
      to.disc(
        z.x - z.w / 2 + 6 + i * 11,
        z.y - 6 - ((i * 7 + Math.floor(tick / 9)) % 4) * (z.h / 7),
        on ? 9 : 4,
        i % 2 ? 0x5a86dc : 0x7fd0b8,
        0.75,
      );
  }
  for (const z of zonesOf(w, ZONE.beam)) {
    const wok = wokIn(w, z, z.t >= BEAM.fires);
    if (z.t < BEAM.fires) {
      const locked = z.t >= BEAM.follows;
      if (!locked || tick % 8 < 5) to.line(z.x, z.y, z.w, z.h, locked ? 2 : 1, C.red, 0.9);
      to.box(z.w - 14, z.h - 1, 28, 3, C.red, locked ? 1 : 0.5);
      // where it would go
      if (wok && isUp(wok))
        for (let i = 0; i < 9; i++)
          if ((i + Math.floor(tick / 5)) % 3)
            to.box(wok.x + ((z.x - wok.x) * i) / 9, wok.y - WOK.high + ((z.y - wok.y + WOK.high) * i) / 9, 4, 4, C.gold);
      continue;
    }
    const u = share(z.t, z.life - 10, z.life);
    const wide = 20 * (1 - u) + (tick % 4);
    const [x, y] = wok ? [wok.x, wok.y - WOK.high] : [z.w, z.h];
    to.line(z.x, z.y, x, y, wide, 0x3f6bff, 0.7);
    to.line(z.x, z.y, x, y, wide * 0.5, C.white);
    if (wok && z.hp) to.line(x, y, z.x, z.y, wide * 0.7, C.gold, 0.9);
    to.disc(x, y, wide * 0.8, C.white);
  }
  if (part === STEP.last && w.run.a) {
    const a = w.run.a;
    if (a > END.quiet) to.box(left - 4, -40, width + 8, 330, 0xffffff, share(a, END.quiet, END.light));
  }
}
