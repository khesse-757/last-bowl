import { TRIP } from '../sim/ball';
import type { Shot } from '../sim/state';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** From orange to gold, and gold blinks: now. */
export const glowRim = (glow: number, time: number): number =>
  glow < 0.5 ? 0xff7a2f : glow < 1 ? 0xffb23c : time % 8 < 4 ? 0xffffff : 0xffd34d;

/** Little flames around a ball that is getting ready. */
export function ballGlow(put: Put, clip: ClipOf, x: number, y: number, glow: number, time: number): void {
  if (glow < 0.35) return;
  put('marks', frameAt(clip('marks', 'glow'), time), x, y + 6, { alpha: 0.4 + glow * 0.6 });
  if (glow < 1) return;
  for (let i = 0; i < 3; i++) {
    const a = time * 0.16 + (i * Math.PI * 2) / 3;
    put('marks', frameAt(clip('marks', 'gold'), time + i * 5), x + Math.cos(a) * 11, y + 3 + Math.sin(a) * 8);
  }
}

/** A cannonball drags its own fire behind it. The meteor drags more. */
export function puntTrail(put: Put, clip: ClipOf, s: Shot, time: number, alpha: number): void {
  const falls = s.look === TRIP.meteor && s.vy > 0;
  const v = Math.hypot(s.vx, s.vy) || 1;
  const n = falls ? 7 : 6;
  for (let i = n; i > 0; i--) {
    const d = i * 9;
    const wave = Math.sin(time * 0.9 + i) * 1.6;
    const [x, y] = [s.x - (s.vx / v) * d + (s.vy / v) * wave, s.y - (s.vy / v) * d + (s.vx / v) * wave];
    if (i > 3) put('fx', frameAt(clip('fx', 'spark'), time + i * 3), x, y, { alpha: alpha * (1 - i / (n + 2)) });
    else put('marks', frameAt(clip('marks', 'flame'), time + i * 4), x, y + 7, { alpha: alpha * (1.1 - i * 0.22) });
  }
  put('marks', frameAt(clip('marks', 'glow'), time), s.x, s.y + 6, { alpha });
}
