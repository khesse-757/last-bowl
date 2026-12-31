import { ZONE, type Zone } from './state';
import type { World } from './world';

/** What people put down: it stands on a floor, goes where that floor goes, and falls when the floor is gone. */
export const PLACED: readonly number[] = [ZONE.camp, ZONE.wall, ZONE.scent, ZONE.table];
/** How far above a floor something may hang and still belong to it: bowls and cakes over a roof, and over a small piece. */
const OVER = { roof: 96, piece: 42 } as const;

/** Everything placed or dropped on a moving floor moves with it. People and creatures are carried by `glide`. */
export function carry(w: World, floor: Zone, dx: number, dy: number): void {
  const top = floor.kind === ZONE.solid ? floor.y - floor.h : floor.y;
  const on = (x: number) => Math.abs(x - floor.x) < floor.w / 2 + 6;
  for (const z of w.zones) {
    if (z === floor || !PLACED.includes(z.kind) || Math.abs(z.y - top) > 1.5 || !on(z.x)) continue;
    z.x += dx;
    z.y += dy;
  }
  const over = floor.w > 150 ? OVER.roof : OVER.piece;
  for (const p of w.pickups) {
    if (p.y > top + 1.5 || p.y < top - over || !on(p.x)) continue;
    p.x += dx;
    p.y += dy;
  }
}
