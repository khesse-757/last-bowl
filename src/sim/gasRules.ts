import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { strength } from './gas';
import { ACT, ZONE } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** How thick the stink is at a point, 0 to 1. */
export function fogThickness(w: World, x: number, y: number): number {
  return w.room.fog * (1 - Math.min(1, w.fog.at(x, Math.max(0, Math.min(269, y))) * 1.6));
}

/** Clouds nibble at foes, eat scent walls and make friends cough. */
export function gasBites(w: World): void {
  const { puffs } = w.gas;
  if (!puffs.length) return;
  const g = w.tune.gas;
  for (const f of [...w.foes]) {
    if (f.gasT > 0) f.gasT--;
    if (f.gasT > 0 || !alive(f)) continue;
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const hit = cloudAt(w, f.x, f.y - size.high / 2, size.half);
    if (hit.power < 0.35) continue;
    f.gasT = steps(g.tickMs);
    const mixed = hit.colors > 1;
    const damage = g.tickDamage * Math.min(1.6, hit.power) * (mixed ? g.mixTimes : 1);
    hitFoe(w, f, { damage, dir: Math.sign(f.x - hit.x) || 1, push: g.push, lift: 0, stunMs: 80, who: hit.owner, from: 'gas' });
    if (mixed) w.emit('mixed', f.x, f.y - size.high, hit.owner);
  }
  for (const z of w.zones) if (z.kind === ZONE.scent && cloudAt(w, z.x, z.y - z.h / 2, z.w / 2).power > 0.3) z.life -= 5;
  // friends' clouds do nothing but this
  w.heroes.forEach((h, i) => {
    if (!h.on || h.coughT > 0 || h.act !== ACT.free || w.run.tick % 8) return;
    const near = puffs.some((p) => p.owner !== i && p.bite > 0 && strength(p) > 0.5 && Math.hypot(p.x - h.x, p.y - h.y + 30) < p.radius);
    if (!near) return;
    h.coughT = 100;
    w.emit('cough', h.x, h.y - 34, i);
  });
}

function cloudAt(w: World, x: number, y: number, half: number): { power: number; colors: number; owner: number; x: number } {
  let power = 0;
  let mask = 0;
  let owner = 0;
  let middle = x;
  let best = 0;
  for (const p of w.gas.puffs) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d > p.radius + half) continue;
    const s = strength(p) * p.bite;
    power += s * 0.6;
    if (s > 0.25) mask |= 1 << p.color;
    if (s > best) [best, owner, middle] = [s, p.owner, p.x];
  }
  let colors = 0;
  for (let c = 0; c < 4; c++) colors += (mask >> c) & 1;
  return { power, colors, owner, x: middle };
}
