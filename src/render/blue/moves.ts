import { MOVES, RISES } from '../../sim/scenes/blue/plan';
import { LONG, STEP } from '../../sim/scenes/finale';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));

/** Over the shops, behind the roofs: how a small friendly moon got the Stink, its eyes, and our bowl. */
export function movesIn(w: World, put: Put, clip: ClipOf): void {
  const { part, partT: t, tick } = w.run;
  if (w.room.scene !== 8) return;
  if (part === STEP.over) {
    const alpha = share(t, LONG.over - 60, LONG.over - 10);
    if (alpha) put('nightmoon', 0, MOVES.x, MOVES.y, { alpha });
    return;
  }
  if (part !== STEP.rises) return;
  if (t >= MOVES.sinks) return closer(t, put, clip);
  const hit = share(t, MOVES.hits, MOVES.hits + 20);
  const knock = t >= MOVES.hits ? Math.sin(hit * Math.PI) * -7 : 0;
  const y = MOVES.y + knock;
  const frame =
    t < MOVES.hits
      ? 0
      : t < MOVES.green
        ? (clip('nightmoon', 'n1').frames[0] ?? 0)
        : t < MOVES.awake
          ? (clip('nightmoon', `n${2 + Math.min(2, Math.floor(share(t, MOVES.green, MOVES.awake) * 3))}`).frames[0] ?? 0)
          : frameAt(clip('nightmoon', t < MOVES.blue ? 'awake' : 'blue'), tick);
  put('nightmoon', frame, MOVES.x, y);
}

/** It opens an eye. Then it comes closer, and closer, and it does not stop. */
function closer(t: number, put: Put, clip: ClipOf): void {
  const u = share(t, MOVES.sinks, RISES.there - 34);
  const alpha = 1 - share(t, RISES.there - 30, RISES.there + 26);
  if (!alpha) return;
  const [small, big] = [clip('mooncomes', 'grow').frames, clip('moonclose', 'grow').frames];
  const n = Math.min(small.length + big.length - 1, Math.floor(u * (small.length + big.length)));
  const [x, y] = [MOVES.x + 26 * u, MOVES.y - 8 * u];
  if (n < small.length) put('mooncomes', small[n] ?? 0, x, y);
  else put('moonclose', big[n - small.length] ?? 0, x, y, { alpha });
}

/** Out of the pot, away from us, and into it. The houses are further away than it is. */
export function flees(w: World, put: Put, clip: ClipOf): void {
  const { part, partT: t, tick } = w.run;
  if (part !== STEP.rises || t < MOVES.goes || t >= MOVES.hits) return;
  const u = share(t, MOVES.goes, MOVES.hits);
  const size = u < 0.36 ? 0 : u < 0.7 ? 1 : 2;
  put(
    'flees',
    frameAt(clip('flees', `s${size}`), tick),
    MOVES.from + (MOVES.x - MOVES.from) * u * u,
    150 - (150 - MOVES.y - 8) * (1 - (1 - u) ** 2),
  );
}
