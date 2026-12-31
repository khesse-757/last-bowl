import { FOE_SIZE } from './body';
import { alive } from './combat';
import { dirX, dirY } from './input';
import { isFriend } from './scenes/kit';
import { FOE, HERO, type Foe, type Hero } from './state';
import type { World } from './world';

/** Things nobody wants a shot to bend to. */
const DULL: readonly number[] = [FOE.lantern, FOE.topping, FOE.dummy];
/** From his chest, where everybody shoots from. */
const chest = (h: Hero): number => h.y - (h.crouch ? 13 : 24);
const middle = (f: Foe): number => f.y - (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high * 0.5;

/** Where a shot goes if nobody helps: one of eight ways, or straight ahead. */
export function plainAngle(h: Hero, bits: number): number {
  // from up on his cards COACH throws them down at an angle
  const up = dirY(bits) || (h.fly ? 1 : 0);
  const side = dirX(bits) || (up && !h.fly ? 0 : h.face);
  // aiming down only makes sense in the air
  const aimY = up > 0 && h.grounded ? 0 : up;
  return Math.atan2(aimY, aimY ? side : h.face);
}

/** The nearest one in a wide cone around where he aims. Null when Aim Help is off, or he shoots low on purpose. */
export function aimedAt(w: World, i: number, bits: number): Foe | null {
  const h = w.heroes[i];
  if (!h?.on || !((w.run.aim >> i) & 1) || h.crouch) return null;
  const { coneDeg, reach, brickReach } = w.tune.aim;
  const plain = plainAngle(h, bits);
  const cone = (coneDeg * Math.PI) / 180;
  let best: Foe | null = null;
  let near = h.kind === HERO.jarl ? brickReach : reach;
  for (const f of w.foes) {
    if (!alive(f) || DULL.includes(f.kind) || isFriend(f)) continue;
    const [dx, dy] = [f.x - h.x, middle(f) - chest(h)];
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - plain), Math.cos(Math.atan2(dy, dx) - plain)));
    const gap = Math.max(0, Math.hypot(dx, dy) - (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).half);
    // straight ahead counts as closer
    const d = gap * (1 + (off / cone) * 0.5);
    if (off < cone && d < near) [best, near] = [f, d];
  }
  return best;
}

/** The way a shot really leaves. */
export function aimAngle(w: World, i: number, bits: number): number {
  const h = w.heroes[i] as Hero;
  const f = aimedAt(w, i, bits);
  return f ? Math.atan2(middle(f) - chest(h), f.x - h.x) : plainAngle(h, bits);
}

/** INK's blasts lean a little on the way, because their targets move. */
export function lean(w: World, s: { owner: number; x: number; y: number; vx: number; vy: number; t: number }): void {
  if (!((w.run.aim >> s.owner) & 1) || s.t > 40) return;
  const v = Math.hypot(s.vx, s.vy);
  let best: Foe | undefined;
  let near = w.tune.aim.leanReach;
  for (const f of w.foes) {
    if (!alive(f) || DULL.includes(f.kind) || isFriend(f)) continue;
    const [dx, dy] = [f.x - s.x, middle(f) - s.y];
    const d = Math.hypot(dx, dy);
    // only what is still in front of it
    if (d < near && dx * s.vx + dy * s.vy > d * v * 0.8) [best, near] = [f, d];
  }
  if (!best || near < 14) return;
  const k = w.tune.aim.lean;
  s.vx += (((best.x - s.x) / near) * v - s.vx) * k;
  s.vy += (((middle(best) - s.y) / near) * v - s.vy) * k;
  const fix = v / (Math.hypot(s.vx, s.vy) || 1);
  s.vx *= fix;
  s.vy *= fix;
}
