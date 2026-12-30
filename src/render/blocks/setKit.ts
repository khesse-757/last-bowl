import { FLOOR } from '../../sim/rooms';
import type { World } from '../../sim/world';
import type { Flat } from './flat';
import { PAINT } from './props';

export type Paint = (to: Flat, w: World, t: number) => void;
/** A door that opens for a moment whenever somebody comes out of it. */
export const seen = (w: World, x: number): boolean => w.foes.some((f) => f.t < 24 && Math.abs(f.x - x) < 60);

/** An open door with a green sign over it. Every scene that has a way out has this one. */
export function exit(to: Flat, x: number, y = FLOOR): void {
  to.block(x - 22, y - 76, 44, 76, 0x3a2438, PAINT.gold);
  to.box(x - 17, y - 70, 34, 70, 0x1c1230);
  to.block(x - 16, y - 94, 32, 12, 0x2f9a5c, 0x8affb0);
  to.box(x - 9, y - 89, 14, 2, PAINT.cream);
  to.box(x + 3, y - 91, 2, 6, PAINT.cream);
}
