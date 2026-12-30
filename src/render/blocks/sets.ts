import { FLOOR } from '../../sim/rooms';
import { POT } from '../../sim/scenes/booth';
import { BIN, HATCH, SINK, WASHER } from '../../sim/scenes/kitchen';
import { WINDOWS } from '../../sim/scenes/escape';
import { ROOF } from '../../sim/scenes/rooms';
import { CHIMNEYS, LAST, PLATES, STAIRS } from '../../sim/scenes/rooftops';
import { block, truck } from './setsRoad';
import { cheese, stoop } from './setsLate';
import type { World } from '../../sim/world';
import type { Flat } from './flat';
import { PAINT } from './props';
import { exit, seen, type Paint } from './setKit';

const booth: Paint = (to, w, t) => {
  // red benches on both sides, and the pot on its stove
  to.block(128, 196, 22, 38, 0x8f1c34, PAINT.red);
  to.block(350, 214, 50, 20, 0x3a2438, PAINT.steelTop);
  const shake = w.run.part === 0 && w.run.partT > 270 ? (t % 4 < 2 ? 2 : -2) : 0;
  to.block(POT - 17 + shake, 194, 34, 20, PAINT.steel, PAINT.steelTop);
  if (w.run.part === 0) to.box(POT - 19 + shake, 190 - (shake ? Math.abs(shake) * 2 : 0), 38, 4, PAINT.gold);
  exit(to, 806);
};

const kitchen: Paint = (to, w) => {
  // the laundry bin: its lid stands up while somebody climbs out
  const lid = seen(w, BIN) ? 16 : 0;
  to.block(BIN - 26, FLOOR - 40, 52, 40, 0x2c62e0, 0x5d93ff);
  to.block(BIN - 28 + lid, FLOOR - 47 - lid, 56 - lid, 6, PAINT.steel, PAINT.steelTop);
  to.box(BIN - 12, FLOOR - 26, 24, 12, PAINT.cream);
  to.block(HATCH - 24, FLOOR - 48, 48, 48, PAINT.wood, PAINT.woodTop);
  to.box(HATCH - 19, FLOOR - 42, 38, 42, seen(w, HATCH) ? PAINT.ink : 0x5c3a28);
  to.block(WASHER - 26, FLOOR - 50, 52, 50, 0xdce6f2, 0xffffff);
  to.box(WASHER - 20, FLOOR - 40, 40, 32, seen(w, WASHER) ? PAINT.ink : PAINT.steel);
  // the hood the pots hang from
  to.block(770, 88, 200, 8, PAINT.steel, PAINT.steelTop);
  // the sink with a very cross broth in it
  if (w.run.part === 2) {
    const y = FLOOR - 40;
    to.disc(SINK + 6, y - 10, 15, PAINT.ink);
    to.disc(SINK + 6, y - 10, 14, 0xd98a2f);
    to.disc(SINK + 1, y - 14, 3, PAINT.cream);
    to.disc(SINK + 9, y - 14, 3, PAINT.cream);
    to.box(SINK, y - 15, 2, 3, PAINT.ink);
    to.box(SINK + 8, y - 15, 2, 3, PAINT.ink);
    to.box(SINK - 2, y - 5, 12, 2, PAINT.ink);
  }
  to.block(SINK - 14, FLOOR - 38, 60, 38, PAINT.steel, PAINT.steelTop);
};

/** The back of a brick building at night, and the thing that is coming up it. */
const escape: Paint = (to, w) => {
  // only the rows near somebody, the rest is off the screen anyway
  const mine = w.heroes.filter((h, i) => h.on && ((w.run.people || 1) >> i) & 1).map((h) => h.y);
  const eye = mine.reduce((a, b) => a + b, 0) / Math.max(1, mine.length);
  to.box(-200, eye - 400, 890, 900, 0x1a1230);
  to.box(0, Math.max(ROOF, eye - 400), 490, 900, 0x4a2c4e);
  for (let y = Math.floor((eye - 320) / 20) * 20; y < eye + 320; y += 20) {
    if (y < ROOF) continue;
    for (let x = (y / 20) % 2 ? 10 : 34; x < 480; x += 48) to.box(x, y, 26, 2, 0x5c3a5e);
  }
  for (const [x, y] of WINDOWS) {
    if (Math.abs(y - eye) > 360) continue;
    const lit = seen(w, x) || y > w.run.a - 300;
    to.block(x - 20, y - 46, 40, 44, 0x2a1c44, PAINT.woodTop);
    to.box(x - 16, y - 41, 32, 36, lit ? PAINT.gold : 0x3a2860);
  }
  // rails, so the landings look like a fire escape
  for (const p of w.room.platforms) {
    if (Math.abs(p.y - eye) > 330) continue;
    for (let x = p.x + 4; x < p.x + p.w; x += 14) to.box(x, p.y - 15, 1, 15, 0x7a6a9a);
    to.box(p.x, p.y - 16, p.w, 1, 0x7a6a9a);
  }
};

/** The Stink itself, in front of everybody it catches. */
export function rising(to: Flat, w: World): void {
  const t = w.run.tick;
  const { a } = w.run;
  to.box(-200, a + 4, 890, 500, 0x5f8f1c, 0.9);
  for (let x = -200; x < 690; x += 14) to.disc(x, a + 6 + Math.sin(t * 0.06 + x * 0.05) * 4, 10, PAINT.green, 0.95);
  for (let i = 0; i < 9; i++) to.disc(30 + i * 54, a + 40 - ((t + i * 37) % 60), 4, 0xd8ff7a, 0.6);
}

const rooftops: Paint = (to, w) => {
  for (const x of STAIRS) {
    to.block(x - 22, FLOOR - 58, 44, 58, 0x5a4378, 0xc9a0dc);
    to.box(x - 14, FLOOR - 46, 28, 46, seen(w, x) ? PAINT.ink : 0x7a3b52);
  }
  for (const x of [...CHIMNEYS, LAST[1].x]) to.block(x - 14, 70, 28, 30, 0x7a3b52, seen(w, x) ? PAINT.gold : PAINT.red);
  to.block(LAST[0].x - 24, FLOOR - 6, 48, 6, PAINT.steel, seen(w, LAST[0].x) ? PAINT.ink : 0x8fd8ff);
  PLATES.forEach((p, n) => {
    const left = n ? w.run.d : w.run.c;
    to.block(p.x - 24, p.y - (left ? 2 : 6), 48, left ? 2 : 6, left ? 0x35b36b : PAINT.red, left ? 0x9af0b8 : 0xffb0b8);
    if (left && !w.run.part) to.box(p.x - 22, p.y - 64, (44 * left) / 260, 3, 0x9af0b8);
  });
  exit(to, 1660);
};

/** What stands behind everybody, by scene number. Rough on purpose: Gate 2.7 draws the ones that were fun. */
export const SETS: readonly (Paint | undefined)[] = [undefined, booth, kitchen, escape, rooftops, truck, block, stoop, cheese];
