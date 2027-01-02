import { BTN } from '../sim/input';
import { BLAST, nearest, WIDE } from '../sim/scenes/fresh';
import { FOE, type Hero } from '../sim/state';
import type { World } from '../sim/world';

/** How a robot flies in Clear the Air: over the nearest one, and the gas does the rest. It is a little late and a little lazy. */
export function airHands(w: World, me: Hero, seat: number): number {
  const beat = (w.run.tick + seat * 17) % 60;
  const f = nearest(w, me);
  if (!f) return 0;
  const near = w.foes.filter(
    (o) => o.kind === FOE.crate && Math.hypot(o.x - me.x, o.y - me.y + 20) < BLAST.near + (WIDE[o.tag] ?? 16),
  ).length;
  if (near > 1 && me.gas >= BLAST.from * 1.6 && beat < 6) return BTN.smash;
  // empty: down, and take a breath
  if (me.grounded && me.gas < 38) return 0;
  const over = f.y - (WIDE[f.tag] ?? 16) - 6;
  const side = f.x > me.x + 8 ? BTN.right : f.x < me.x - 8 ? BTN.left : 0;
  if (me.grounded) return beat % 20 < 14 ? side | BTN.jump : side;
  return side | (me.y > over && me.gas > 2 ? BTN.jump : 0);
}
