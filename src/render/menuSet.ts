import { ZONE } from '../sim/state';
import type { World } from '../sim/world';
import { frameAt } from './clips';
import type { ClipOf, Put } from './cast';

/** Dinner, in steps. The smell goes up, somebody turns up behind the roof, and then they all let one go. */
export const DINNER = { rises: 110, farts: 440, sees: 462, flees: 520, gone: 560, ends: 660 } as const;
/** How far the face sits behind the roof, and where it stops. */
const PEEK = { hides: 172, up: 56 } as const;

/** How high the Stink is while they eat: nothing at all, or the middle of its face. */
export function peekAt(t: number): { y: number; mood: 'sniff' | 'stare' } | null {
  if (t < DINNER.rises || t >= DINNER.gone) return null;
  const deep = PEEK.hides - PEEK.up;
  const u = Math.min(1, (t - DINNER.rises) / 120);
  const down = Math.max(0, (t - DINNER.flees) / (DINNER.gone - DINNER.flees));
  const y = PEEK.hides - deep * (1 - (1 - u) ** 2) + deep * down * down;
  return { y: Math.round(y), mood: t < DINNER.sees ? 'sniff' : 'stare' };
}

/** Outside that window for years, watching four friends laugh over a bowl. Until they all let one go. */
export function peeks(w: World, put: Put, clip: ClipOf): void {
  if (w.room.place !== 'menu') return;
  const table = w.zones.find((z) => z.kind === ZONE.table);
  const at = table && peekAt(table.t);
  if (at) put('stinkface', frameAt(clip('stinkface', at.mood), table.t), table.x - 14, at.y + Math.sin(table.t * 0.06) * 2);
}
