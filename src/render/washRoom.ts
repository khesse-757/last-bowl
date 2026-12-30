import { TRICK } from '../sim/enemies/washer';
import { BREATH, fanOf, mouthOf } from '../sim/enemies/washerTricks';
import { heatOf, SHELF } from '../sim/scenes/shelves';
import { FOE, MISSILE, MODE, ZONE, type Foe } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { board } from './furniture';

/** Red, brighter and brighter, then it is gone and only the steam is left. */
export function shelves(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  for (const z of w.zones) {
    if (z.kind !== ZONE.plat || z.owner !== SHELF) continue;
    const heat = heatOf(z);
    const left = z.x - z.h / 2;
    if (heat < 2) {
      const fast = heat > 0.6 ? 6 : 12;
      const lit = heat > 0 && t % fast < fast / 2;
      const shake = heat > 0.5 ? (t % 4 < 2 ? 1 : -1) : 0;
      board(put, clip, 'wood', left + shake, z.y, z.h, heat ? { tint: lit ? 0xff5a3a : 0xff9a6a, rim: lit ? 0xffe27a : 0xff2a3c } : {});
    }
    if (!heat) continue;
    for (let i = 0; i < 6; i++) {
      const up = (t * 1.3 + i * 17) % 46;
      const x = left + 8 + ((i * 41) % (z.h - 12));
      put('fx', frameAt(clip('fx', 'dust'), i * 5 + up * 0.3), x, z.y - (heat < 2 ? 2 : -10) - up, {
        alpha: 0.75 - up / 70,
        tint: heat < 2 ? 0xffe0d0 : 0xffffff,
      });
    }
  }
}

/** Everything the Dishwasher tells you before it does it. */
export function washerSigns(w: World, put: Put, clip: ClipOf): void {
  for (const f of w.foes) {
    if (f.kind !== FOE.washer) continue;
    const winds = f.mode === MODE.warn;
    if (f.bounces === TRICK.breath && (winds || (f.mode === MODE.act && f.t < BREATH.in))) wind(f, w.run.tick, winds ? 0.4 : 1, put, clip);
    if (f.bounces === TRICK.forks && (winds || (f.mode === MODE.act && f.t > 4 && f.t < 40))) lines(w, f, put, clip);
  }
}

/** The air itself goes in: long streaks, all toward the mouth. */
function wind(f: Foe, t: number, share: number, put: Put, clip: ClipOf): void {
  const [mx, my] = mouthOf(f);
  for (let i = 0; i < 26 * share; i++) {
    const u = ((t * (2 + share) + i * 41) % 120) / 120;
    const from = 330 - (i % 5) * 34;
    const a = ((i * 37) % 23) / 23 - 0.72;
    const r = from * (1 - u * u);
    const [x, y] = [mx + f.face * Math.cos(a) * r, my + Math.sin(a) * r * 0.75];
    for (let k = 0; k < 3; k++)
      put('fx', clip('fx', 'dust').frames[1] ?? 0, x + f.face * k * 7, y + Math.sin(a) * k * 5, {
        alpha: 0.25 + u * 0.5 - k * 0.1,
        tint: 0xbfe6ff,
      });
  }
}

function lines(w: World, f: Foe, put: Put, clip: ClipOf): void {
  const [mx, my] = mouthOf(f);
  const share = f.mode === MODE.warn ? f.t / steps(w.tune.washer.warnMs) : 1;
  const frame = clip('aim', 'dot').frames[f.t % (share > 0.6 ? 6 : 12) < (share > 0.6 ? 3 : 6) ? 1 : 0] ?? 0;
  for (const a of fanOf(w, f))
    for (let n = 2; n < 6 + share * 16; n++) put('aim', frame, mx + Math.cos(a) * n * 14, my + Math.sin(a) * n * 14);
}

/** Which picture points right, down right, down and so on. The first one points up and to the right. */
const WAYS = [0, 3, 2, 5, 4, 7, 6, 1] as const;
/** A fork points where it flies: eight pictures, one for each way. */
export const forkFrame = (vx: number, vy: number): number => WAYS[(Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) + 9) % 8] ?? 0;
export const isFork = (kind: number): boolean => kind === MISSILE.fork;
