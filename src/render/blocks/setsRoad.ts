import { FLOOR } from '../../sim/rooms';
import { FOE, ZONE, type Zone } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from './flat';
import { PAINT } from './props';
import { seen, type Paint } from './setKit';
import { HOLES } from '../../sim/scenes/block';
import { BRIDGE, comingSoon, DECK, TRAPDOOR } from '../../sim/scenes/truck';

export const truck: Paint = (to, w, t) => {
  const { d } = w.run;
  // the road, with lines that show how fast this is going
  to.box(-10, 230, 900, 120, 0x2a2038);
  for (let i = 0; i < 9; i++) to.box(i * 100 - (d % 100), 252, 48, 3, PAINT.gold);
  const { x, y, cab, end } = DECK;
  const jolt = Math.floor(t / 7) % 5 === 0 ? 1 : 0;
  for (const wheel of [x + 50, x + 110, cab + 34]) {
    to.disc(wheel, 236, 14, PAINT.ink);
    to.disc(wheel, 236, 7, PAINT.steel);
    const a = d * 0.06;
    to.box(wheel + Math.cos(a) * 5 - 1, 236 + Math.sin(a) * 5 - 1, 3, 3, PAINT.cream);
  }
  to.block(x, y + jolt, cab - x, 40, 0xe5384f, PAINT.cream);
  to.box(x + 40, y + 12, 250, 18, PAINT.cream);
  for (let i = 0; i < 12; i++) to.box(x + 50 + i * 20, y + 16 + (i % 2) * 5, 14, 3, 0xd98a2f);
  to.block(cab, y - 22 + jolt, end - cab, 62, 0x2c62e0, 0x5d93ff);
  to.box(cab + 34, y - 14, 28, 22, 0x8fd8ff);
  if (w.crew > 2) to.block(TRAPDOOR - 15, y - (seen(w, TRAPDOOR) ? 8 : 2), 30, 4, PAINT.wood, PAINT.woodTop);
  // dinner is at the wheel, until the bridge
  const flat = w.run.t > BRIDGE + 40;
  to.box(cab + 38, y - (flat ? 3 : 12), 20, flat ? 10 : 18, 0xd98a2f);
  to.box(cab + 44, y - (flat ? 1 : 8), 3, 3, PAINT.ink);
  to.box(cab + 52, y - (flat ? 1 : 8), 3, 3, PAINT.ink);
  for (const z of w.zones) {
    if (z.kind === ZONE.plat && z.owner === 9) bike(to, z.x, z.y);
    if (z.kind === ZONE.hazard) sign(to, z);
  }
};

function sign(to: Flat, z: Zone): void {
  const [left, top] = [z.x - z.w / 2, z.y - z.h];
  if (z.owner === 2) {
    to.box(z.x - 2, top - 200, 4, 200, PAINT.steel);
    to.block(left, top, z.w, z.h, 0x2f9a5c, PAINT.cream);
    to.box(left + 8, z.y - 14, z.w - 16, 4, PAINT.cream);
  } else if (z.owner === 3) for (let i = 0; i < 3; i++) to.box(left + i * 6, top, 6, z.h, i % 2 ? PAINT.cream : PAINT.red);
  else {
    to.block(left, top - 60, z.w, z.h + 60, 0x5a4378, 0xc9a0dc);
    for (let i = 0; i < z.w; i += 24) to.box(left + i, z.y - 10, 12, 8, PAINT.gold);
  }
}

function bike(to: Flat, x: number, y: number): void {
  for (const s of [-1, 1]) {
    to.disc(x + s * 15, y + 12, 8, PAINT.ink);
    to.disc(x + s * 15, y + 12, 3, PAINT.steelTop);
  }
  to.block(x - 14, y + 2, 28, 7, PAINT.red, 0xffb0b8);
  to.box(x + 12, y - 12, 3, 14, PAINT.steelTop);
}

export const block: Paint = (to, w) => {
  // three houses with the front taken off, so you can see who is in there
  for (const [x, top, width] of [
    [70, 40, 350],
    [550, 94, 320],
    [1000, 40, 420],
  ] as const) {
    to.box(x - 4, top - 22, width + 8, FLOOR - top + 22, PAINT.ink);
    to.box(x, top - 18, width, FLOOR - top + 18, 0x3d2a52);
    to.box(x - 8, top - 26, width + 16, 7, 0x8f1c34);
    for (let y = top - 6; y < FLOOR - 40; y += 54) for (let k = x + 60; k < x + width - 40; k += 96) to.box(k, y, 24, 26, 0x6a4a8a);
  }
  for (const h of HOLES) {
    const busy = seen(w, h.x);
    if (h.y === FLOOR) {
      to.box(h.x - 18, FLOOR + 1, 36, 5, PAINT.ink);
      to.block(h.x - 16 + (busy ? 22 : 0), FLOOR - 2, 32, 3, PAINT.steel, PAINT.steelTop);
    } else {
      to.block(h.x - 13, h.y - 40, 26, 40, PAINT.wood, PAINT.woodTop);
      if (busy) to.box(h.x - 9, h.y - 36, 18, 36, PAINT.ink);
    }
  }
};

/** A small green arrow at the edge of the screen for every vent that is out of sight. */
export function pointers(to: Flat, w: World, left: number, width: number): void {
  for (const f of w.foes) {
    if (f.kind !== FOE.vent || f.hp <= 0 || (f.x > left + 12 && f.x < left + width - 12)) continue;
    const side = f.x < left ? 1 : -1;
    const x = side > 0 ? left + 8 : left + width - 8;
    const pulse = Math.floor(w.run.tick / 14) % 2;
    for (let i = 0; i < 8; i++) to.box(x + side * (i + pulse) - 1, f.y - 24 - i, 2, i * 2 + 1, i < 7 ? PAINT.green : PAINT.ink);
  }
}

/** What is about to hit the crew blinks at the edge it comes from, a second early. */
export function danger(to: Flat, w: World, left: number, width: number): void {
  if (w.room.scene !== 5) return;
  const next = w.zones.find((z) => z.kind === ZONE.hazard && z.x > left + width - 10);
  const soon = comingSoon(w);
  if ((!next && !soon) || w.run.tick % 10 < 4) return;
  const low = next ? next.owner === 3 : soon === 1;
  const x = left + width - 26;
  const y = low ? 160 : 112;
  to.block(x - 12, y, 26, 26, PAINT.gold, PAINT.cream);
  // an arrow: down means duck, up means jump
  for (let i = 0; i < 8; i++) {
    const half = low ? i : 7 - i;
    to.box(x - half, y + (low ? 5 : 13) + i, half * 2 + 2, 1, PAINT.ink);
  }
  to.box(x - 2, y + (low ? 13 : 5), 6, 8, PAINT.ink);
}
