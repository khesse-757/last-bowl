import { FLOOR } from '../sim/rooms';
import { BLINKS, givesOf, ROOF, staysOf } from '../sim/scenes/rush';
import { FOE, MODE } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { board } from './furniture';

/** The lanterns: a glow behind each, in two hard steps. */
export function rushBack(to: Flat, w: World): void {
  const t = w.run.tick;
  for (const f of w.foes) {
    if (f.kind !== FOE.lantern || f.mode === MODE.dying) continue;
    const r = 20 + Math.round(Math.sin(t * 0.1 + f.tag) * 2);
    to.disc(f.x, f.y - 16, r + 7, 0xb8ff3a, 0.12);
    to.disc(f.x, f.y - 16, r, 0xd9ff6a, 0.2);
  }
}

/** In front of the roofs: what waits for everybody who falls. Bright lumps on top, and darker the deeper it gets. */
export function rushFront(to: Flat, w: World, left: number, width: number): void {
  const t = w.run.tick;
  const top = FLOOR - 4;
  const rows = [
    [0x5f7426, 14, 0.5, 46],
    [0x8fa032, 7, -0.35, 38],
    [0xb7c94a, 1, 0.7, 30],
    [0x6f8428, -10, -0.5, 42],
    [0x48591f, -24, 0.4, 50],
    [0x2c3a2a, -40, -0.3, 56],
  ] as const;
  for (const [color, high, pace, gap] of rows) {
    for (let x = Math.floor((left - 60) / gap) * gap; x < left + width + 60; x += gap) {
      const n = x / gap;
      to.disc(x + ((t * pace) % gap), top + 12 - high + Math.sin(t * 0.05 + n * 1.7) * 3, gap * 0.56, color);
    }
    to.box(left - 8, top + 14 - high, width + 16, 120, color);
  }
  // bubbles that come up and burst
  for (let n = 0; n < 9; n++) {
    const age = (t + n * 37) % 110;
    const x = Math.floor(left / 480) * 480 + ((n * 131 + Math.floor((t + n * 37) / 110) * 53) % 960);
    const y = top + 44 - age * 0.45;
    if (age < 96) to.ring(x, y, 2 + age * 0.04, 0xd9e85c, 0.9);
    else to.ring(x, y, 7 + (age - 96) * 0.5, 0xf0ff9a, 0.7, 0.6);
  }
}

export function rushSet(w: World, put: Put, clip: ClipOf): void {
  const holds = givesOf(w);
  for (const z of w.zones) {
    if (z.owner !== ROOF) continue;
    // it shakes harder until it goes, falls in one piece, and blinks a little before it is back
    const u = z.w > 0 ? z.hp / holds : 0;
    const shake = u > 0.25 ? Math.round(Math.sin(z.hp * 1.9) * (0.6 + u * 2)) : 0;
    const down = z.w > 0 ? 0 : z.hp * z.hp * 0.07;
    if (down < 90)
      board(put, clip, 'crumble', z.x - z.h / 2 + shake, z.y + down, z.h, { tint: u > 0.6 && z.hp % 8 < 4 ? 0xff9a8a : undefined });
    else if (z.hp > 150 && z.hp % 10 < 5) board(put, clip, 'crumble', z.x - z.h / 2, z.y, z.h, { alpha: 0.5 });
  }
  for (const f of w.foes) {
    if (f.kind !== FOE.lantern || f.mode === MODE.dying) continue;
    const ends = staysOf(w) - f.t;
    // it says so before it leaves
    const off = ends < BLINKS && f.t % 16 < 7;
    put('lantern', frameAt(clip('lantern', off ? 'off' : 'on'), w.run.tick + f.id * 9), f.x, f.y, {
      tint: 0xd4ff7a,
      rim: off ? undefined : 0xf4ffb0,
    });
  }
}
