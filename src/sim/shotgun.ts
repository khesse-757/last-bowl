import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { ZONE, type Hero } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** What is left of a blast at this distance, 1 when touching. */
export function falloff(w: World, gap: number): number {
  const { touch, weakAt, weak, reach } = w.tune.bricks;
  if (gap <= touch) return 1;
  if (gap >= reach) return 0;
  if (gap <= weakAt) return 1 - ((1 - weak) * (gap - touch)) / (weakAt - touch);
  return weak * (1 - (0.6 * (gap - weakAt)) / (reach - weakAt));
}

/** One barrel of bricks: everybody in the cone at once, thrown by how close they stood. And it kicks. */
export function blast(w: World, i: number, h: Hero, x: number, y: number, angle: number): void {
  const b = w.tune.bricks;
  const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
  h.ammo--;
  h.reloadT = h.ammo > 0 ? steps(b.idleMs) : steps(b.reloadMs);
  for (const f of [...w.foes]) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (!alive(f)) continue;
    // from his chest to the nearest part of the foe
    const nx = Math.max(f.x - size.half, Math.min(f.x + size.half, h.x)) - h.x;
    const ny = Math.max(f.y - size.high, Math.min(f.y, h.y - (h.crouch ? 13 : 24))) - (h.y - (h.crouch ? 13 : 24));
    const gap = Math.max(0, Math.hypot(nx, ny) - 13);
    const [mx, my] = [f.x - h.x + ax * 12, f.y - size.high / 2 - (h.y - 24) + ay * 12];
    const facing = (mx * ax + my * ay) / (Math.hypot(mx, my) || 1);
    const power = falloff(w, gap);
    if (!power || facing < (gap < b.touch ? 0.35 : Math.cos((b.spreadDeg * Math.PI) / 180))) continue;
    hitFoe(w, f, {
      damage: b.damage * power,
      dir: Math.sign(f.x - h.x) || h.face,
      push: b.push * (0.35 + power * 0.65),
      lift: power > 0.3 ? b.lift * power : 0,
      stunMs: b.stunMs,
      freezeMs: 20 + b.freezeMs * power,
      shake: power > 0.5 ? 4 : 0,
      who: i,
      from: 'shot',
    });
  }
  // bricks go straight through perfume
  for (const z of w.zones) if (z.kind === ZONE.scent && (z.x - h.x) * ax > -10 && Math.abs(z.x - h.x) < b.reach * 0.8) z.life = 0;
  h.vx -= ax * pps(b.kick) * (h.grounded ? 1 : 1.3);
  if (!h.grounded && ay > 0.5) h.vy = Math.min(h.vy, -pps(b.kick) * 1.5);
  w.emit('blast', x, y, i, (angle * 180) / Math.PI, h.face);
}

/** Bricks snap back in: one with every swing of the hammer, or both after a short wait. */
export function stepReload(w: World, i: number, h: Hero): void {
  if (h.reloadT <= 0) return;
  if (--h.reloadT > 0) {
    // two clicks on the way, one per brick
    if (!h.ammo && h.reloadT === Math.round(steps(w.tune.bricks.reloadMs) * 0.4)) w.emit('snap', h.x, h.y - 30, i, 1);
    return;
  }
  h.ammo = w.tune.bricks.shells;
  w.emit('snap', h.x, h.y - 30, i, 2);
}

export function snapOne(w: World, i: number, h: Hero): void {
  if (h.ammo >= w.tune.bricks.shells) return;
  h.ammo++;
  h.reloadT = h.ammo >= w.tune.bricks.shells ? 0 : steps(w.tune.bricks.idleMs);
  w.emit('snap', h.x, h.y - 30, i, h.ammo);
}
