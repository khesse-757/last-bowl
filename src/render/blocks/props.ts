import { FLOOR } from '../../sim/rooms';
import { FOE, MODE, PICKUP, ZONE, type Foe } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from './flat';

export const PAINT = { wood: 0x8a5a3c, woodTop: 0xd9a066, steel: 0x66708c, steelTop: 0xb9c4da, red: 0xe5384f, gold: 0xffd34d, cream: 0xfff6d8, ink: 0x120a20, green: 0x9be12f, pink: 0xff8fb8 } as const; // prettier-ignore

/** The furniture everybody stands on or bumps into. The same look in every scene, so it reads at once. */
export function props(to: Flat, w: World): void {
  const [top, face] = w.room.scene === 2 || w.room.scene === 1 ? [PAINT.woodTop, PAINT.wood] : [0xc9a0dc, 0x5a4378];
  for (const p of w.room.platforms) {
    to.block(p.x, p.y, p.w, 7, face, top);
    if (w.room.scene === 2 && p.y > 180) to.box(p.x + 6, p.y + 7, p.w - 12, FLOOR - p.y - 7, 0x3a2438, 0.55);
  }
  for (const z of w.zones) {
    const x = z.x - z.w / 2;
    if (z.kind === ZONE.plat && z.owner !== 9 && z.owner !== 8) to.block(x, z.y, z.w, 8, 0xd98a2f, 0xffe08a);
    if (z.kind === ZONE.solid) solid(to, z.x, z.y, z.w, z.h, z.owner);
    if (z.kind === ZONE.spring) {
      const n = Math.max(3, Math.round(z.w / 10));
      for (let i = 0; i < n; i++) to.box(x + (i * z.w) / n, z.y, z.w / n, 7, i % 2 ? 0xfff6d8 : 0xe5384f);
      to.box(x, z.y + 7, z.w, 2, PAINT.ink);
    }
    if (z.kind === ZONE.fan) {
      to.block(x, z.y - 4, z.w, 12, PAINT.steel, PAINT.steelTop);
      for (let i = 0; i < 6; i++)
        to.box(x + 4 + ((i * 13) % (z.w - 8)), z.y - 10 - ((w.run.tick * 2 + i * 31) % (z.h - 14)), 2, 7, 0x8fd8ff, 0.7);
    }
    if (z.kind === ZONE.hazard && z.owner === 1) {
      to.box(x - 1, z.y - z.h / 2 - 3, z.w + 2, 7, PAINT.ink);
      to.box(x, z.y - z.h / 2 - 2, z.w, 5, PAINT.cream);
      to.box(x + 3, z.y - z.h / 2 - 1, z.w - 6, 2, 0x5d93ff);
    }
  }
  for (const p of w.pickups) if (p.kind === PICKUP.swirl) swirl(to, p.x, p.y + Math.sin(w.run.tick * 0.06 + p.x) * 2);
}

function solid(to: Flat, x: number, y: number, w: number, h: number, owner: number): void {
  if (owner === 2) {
    to.block(x - w / 2, y - h, w, h - 3, 0xdce6f2, 0xffffff);
    to.box(x - w / 2 + 3, y - h + 8, 3, 18, PAINT.steel);
    for (const s of [-1, 1]) to.disc(x + s * 5, y - 2, 2, PAINT.ink);
    // somebody drew an arrow on it
    to.box(x - 4, y - 26, 8, 2, PAINT.red);
    to.box(x + 2, y - 28, 2, 6, PAINT.red);
    return;
  }
  to.block(x - w / 2, y - h, w, h, 0x7a3b52, 0xe5384f);
  for (let i = 8; i < h; i += 16) to.box(x - w / 2 + 2, y - h + i, w - 4, 6, PAINT.gold);
}

/** A slice of fish cake: white, with a pink curl. */
export function swirl(to: Flat, x: number, y: number): void {
  to.disc(x, y - 5, 5, PAINT.ink);
  to.disc(x, y - 5, 4, 0xffffff);
  to.box(x - 2, y - 7, 4, 1, PAINT.pink);
  to.box(x + 1, y - 6, 1, 3, PAINT.pink);
  to.box(x - 2, y - 4, 3, 1, PAINT.pink);
  to.box(x - 2, y - 5, 1, 1, PAINT.pink);
}

/** Things that can be hit. A lever glows until somebody does. */
export function gadgets(to: Flat, w: World): void {
  const t = w.run.tick;
  for (const f of w.foes) {
    if (f.kind < FOE.lever || (f.mode === MODE.dying && f.t % 4 < 2)) continue;
    const white = f.flash > 0;
    if (f.kind === FOE.lever) lever(to, f, t, white);
    else if (f.kind === FOE.pot) pot(to, f);
    else if (f.kind === FOE.topping) topping(to, f, t);
    else if (f.kind === FOE.pigeon) pigeon(to, f, t);
    else if (f.kind === FOE.vent) vent(to, f, t, white);
    else if (f.kind === FOE.scooter) scooter(to, f, t, white);
    else if (f.kind === FOE.string) string(to, f, t, white);
  }
}

function lever(to: Flat, f: Foe, t: number, white: boolean): void {
  to.ring(f.x, f.y - 13, 15 + Math.sin(t * 0.12) * 2, PAINT.gold, 0.9);
  to.block(f.x - 8, f.y - 5, 16, 5, PAINT.steel, PAINT.steelTop);
  to.disc(f.x, f.y - 13, 8, PAINT.ink);
  to.disc(f.x, f.y - 13, 7, white ? 0xffffff : PAINT.red);
  to.box(f.x - 3, f.y - 17, 4, 2, 0xffb0b8);
}

function pot(to: Flat, f: Foe): void {
  // it hangs from the hood by a chain until somebody hits it
  if (!f.rest) to.line(f.x, 96, f.x, f.y - 18, 1, PAINT.steelTop);
  to.block(f.x - 12, f.y - 18, 24, 16, PAINT.steel, PAINT.steelTop);
  to.box(f.x - 17, f.y - 14, 5, 3, PAINT.ink);
  to.box(f.x + 12, f.y - 14, 5, 3, PAINT.ink);
}

function topping(to: Flat, f: Foe, t: number): void {
  const run = Math.floor(t / 4 + f.tag) % 2;
  const y = f.y - 5;
  for (const s of [-1, 1]) to.box(f.x + s * 3 - 1, y, 2, s > 0 === !!run ? 3 : 5, PAINT.ink);
  const [color, light] = [[0xfff6d8, 0xffc145], [0xe5384f, 0xffb0b8], [0xf0e4ff, 0xc9b8e8]][f.tag % 3] as [number, number]; // prettier-ignore
  to.disc(f.x, y - 6, 8, PAINT.ink);
  to.disc(f.x, y - 6, 7, color);
  to.disc(f.x - f.face * 2, y - 4, 3, light);
  // looking back over its shoulder
  for (const s of [0, 4]) to.box(f.x - f.face * 4 + s, y - 9, 2, 3, PAINT.ink);
}

function pigeon(to: Flat, f: Foe, t: number): void {
  const up = Math.floor(t / 6 + f.id) % 2;
  to.disc(f.x, f.y - 7, 6, PAINT.ink);
  to.disc(f.x, f.y - 7, 5, 0x9fb0cc);
  to.disc(f.x + f.face * 6, f.y - 11, 3, 0x66d0b0);
  to.box(f.x + f.face * 9, f.y - 11, 3, 2, PAINT.gold);
  to.box(f.x - 6, up ? f.y - 17 : f.y - 7, 9, 5, 0x66708c);
  swirl(to, f.x, f.y + 9);
}

function vent(to: Flat, f: Foe, t: number, white: boolean): void {
  const shut = f.tag === 1 && f.mode === MODE.warnSlam;
  const legs = f.tag === 2;
  const y = legs ? f.y - 9 : f.y;
  if (legs) for (const s of [-1, 1]) to.box(f.x + s * 9 - 2, y, 4, Math.floor(t / 5) % 2 === (s > 0 ? 0 : 1) ? 9 : 6, PAINT.ink);
  to.block(f.x - 20, y - 32, 40, 32, white ? 0xffffff : 0x4f6a3a, shut ? PAINT.steelTop : PAINT.green);
  for (let i = 0; i < 4; i++) to.box(f.x - 15, y - 26 + i * 6, 30, shut ? 5 : 3, shut ? PAINT.steelTop : PAINT.ink);
  if (!shut)
    for (let i = 0; i < 5; i++) to.disc(f.x - 14 + i * 7, y - 36 - ((t + i * 23) % 40), 4 - ((t + i * 23) % 40) / 12, PAINT.green, 0.5);
  to.box(f.x - 18, y - 40, 36, 4, PAINT.ink);
  to.box(f.x - 17, y - 39, (34 * Math.max(0, f.hp)) / f.max, 2, PAINT.gold);
}

function scooter(to: Flat, f: Foe, t: number, white: boolean): void {
  for (const s of [-1, 1]) {
    to.disc(f.x + s * 14, f.y - 6, 6, PAINT.ink);
    to.box(f.x + s * 14 - 1 + (Math.floor(t / 2) % 3) - 1, f.y - 7, 2, 2, PAINT.steelTop);
  }
  to.block(f.x - 16, f.y - 16, 32, 7, white ? 0xffffff : 0x35b36b, 0x9af0b8);
  to.box(f.x + f.face * 13, f.y - 30, 3, 16, PAINT.steel);
  // a sock drives, of course, and looks where it is going now and then
  to.box(f.x - 9, f.y - 38, 14, 23, PAINT.ink);
  to.box(f.x - 8, f.y - 37, 12, 21, PAINT.cream);
  to.box(f.x - 8, f.y - 34, 12, 3, PAINT.red);
  to.box(f.x - 1, f.y - 29, 2, 3, PAINT.ink);
  to.box(f.x + 2, f.y - 29, 2, 3, PAINT.ink);
}

function string(to: Flat, f: Foe, t: number, white: boolean): void {
  for (let i = 0; i < 8; i++)
    to.box(f.x - 5 + Math.sin(t * 0.1 + i * 0.7) * 3, f.y - 70 + i * 9, 10 - i * 0.4, 10, white ? 0xffffff : i % 2 ? 0xffc145 : 0xffe27a);
  to.disc(f.x + Math.sin(t * 0.1) * 3, f.y - 70, 8, white ? 0xffffff : 0xffe27a);
}
