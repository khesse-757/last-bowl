import { theStink } from '../sim/scenes/chase';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import type { Light } from './pipeline';

const GOLD = [1, 0.76, 0.3] as const;
/** From its feet to the bowl in its belly. */
const BELLY = { fly: 16, hurt: 16, tired: 10, held: 0, belly: 0 } as const;

/** The one we are after. */
export function villain(w: World, put: Put, clip: ClipOf): void {
  const s = theStink(w);
  if (!s) return;
  const t = w.run.tick;
  if (s.look === 'belly') return put('belly', frameAt(clip('belly', 'loop'), t), s.x, s.y);
  if (s.look === 'held') return put('held', frameAt(clip('held', 'loop'), t), s.x, s.y);
  if (s.look === 'tired') return put('tired', frameAt(clip('tired', 'loop'), t), s.x, s.y, { face: s.face });
  put('villain', frameAt(clip('villain', s.look), t), s.x, s.y, { face: s.face });
  // it drips and trails
  for (let i = 0; i < 4; i++) {
    const u = (t * 1.3 + i * 12) % 48;
    put('fx', frameAt(clip('fx', 'dust'), i * 7 + u), s.x - s.face * (60 + u), s.y - 18 + ((i * 13) % 22), {
      tint: 0xb7c94a,
      alpha: 0.8 - u / 64,
    });
  }
}

/** Dinner is warm, and it lights up whatever is next to it. */
export function bowlLight(w: World, left: number, top: number, width: number): Light | null {
  const s = theStink(w);
  if (!s || s.x < left - 90 || s.x > left + width + 90) return null;
  return { x: s.x - left, y: s.y - BELLY[s.look] - top, radius: 84, power: 0.45, color: GOLD };
}
