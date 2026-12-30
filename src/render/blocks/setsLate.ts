import { FLOOR } from '../../sim/rooms';
import { FOE, ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from './flat';
import { PAINT } from './props';
import { exit, type Paint } from './setKit';
import { MELTS } from '../../sim/scenes/changes';
import { LONG, STEP } from '../../sim/scenes/finale';
import { together } from '../../sim/scenes/halves';
import { CART, STEPS } from '../../sim/scenes/stoop';

export const stoop: Paint = (to, _, t) => {
  // the cart, with one lamp on
  to.block(CART - 46, FLOOR - 34, 92, 26, 0x8f1c34, PAINT.red);
  for (const s of [-1, 1]) to.disc(CART + s * 30, FLOOR - 6, 7, PAINT.ink);
  for (const s of [-44, 40]) to.box(CART + s, FLOOR - 84, 4, 50, PAINT.wood);
  for (let i = 0; i < 10; i++) to.box(CART - 52 + i * 10.4, FLOOR - 92, 11, 12, i % 2 ? PAINT.cream : PAINT.red);
  to.disc(CART, FLOOR - 70, 5, PAINT.gold);
  for (let i = 0; i < 3; i++)
    to.box(CART - 16 + i * 14 + Math.sin(t * 0.05 + i) * 2, FLOOR - 48 - ((t / 3 + i * 9) % 18), 2, 5, PAINT.cream, 0.5);
  // the stoop
  to.block(STEPS - 34, FLOOR - 100, 68, 66, 0x5a4378, 0xc9a0dc);
  to.box(STEPS - 14, FLOOR - 88, 28, 54, 0x3a2438);
  to.block(STEPS - 50, 198, 100, 36, 0x6a5478, 0xc9a0dc);
  to.block(STEPS - 60, 216, 120, 18, 0x7a6488, 0xd8b8ec);
  exit(to, 736);
};

/** What falls, and which half is hurting. Everything else on this street is painted or drawn in `finaleSet.ts`. */
export const cheese: Paint = (to, w) => {
  const { part, a } = w.run;
  for (const z of w.zones) {
    if (z.kind !== ZONE.hazard || z.owner !== 5) continue;
    if (z.t < 56) to.box(z.x - 10, FLOOR - 1, 20, 3, z.t % 10 < 5 ? PAINT.red : PAINT.ink);
    else {
      to.disc(z.x, z.y - 8, 10, PAINT.ink);
      to.disc(z.x, z.y - 8, 9, 0xffc145);
      to.disc(z.x - 3, z.y - 10, 2, 0xd98a2f);
    }
  }
  if (part === STEP.halves)
    for (const f of w.foes) {
      // a half that is not hurt stands under the other one's protection
      const hurt = f.tag ? w.run.b : a;
      if (f.kind === FOE.halfCheese) to.ring(f.x, f.y - 15, 25, hurt ? PAINT.red : 0x8fd8ff, 0.9, hurt ? hurt / together(w) : 1);
    }
};

/** How high the hot cheese stands. It comes up out of the pot, and later it goes back to where it came from. */
function fondueAt(w: World): number {
  const { part, partT, a } = w.run;
  if (part === STEP.pot) return a;
  if (part === STEP.over) return a + Math.max(0, partT - 10) * 0.6;
  if (part === STEP.melts) return partT < MELTS.warm ? 999 : 262 - ((partT - MELTS.warm) / (LONG.melts - MELTS.warm)) * 36;
  return 999;
}
/** Hot cheese, in front of everybody's feet. */
export function melted(to: Flat, w: World): void {
  if (w.room.scene !== 8) return;
  const t = w.run.tick;
  const a = fondueAt(w);
  if (a > 300) return;
  to.box(-120, a + 5, 1100, 200, 0xe39a2a);
  for (let x = -120; x < 900; x += 16) to.disc(x, a + 8 + Math.sin(t * 0.05 + x * 0.04) * 2, 10, 0xffc145);
  for (let i = 0; i < 12; i++) to.disc(-40 + i * 78, a + 24 + ((i * 31) % 30), 3 + (Math.floor(t / 20 + i) % 3), 0xffe08a);
}
