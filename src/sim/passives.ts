import { alive } from './combat';
import { FLOOR } from './rooms';
import { ACT, HERO, ZONE, type Foe, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** JARL prints a low wall when he stands still. COACH whistles at whoever needs attention. */
export function stepPassive(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  if (h.passiveT > 0) h.passiveT--;
  const quiet = h.act === ACT.free && h.grounded && Math.abs(h.vx) < 0.1 && !h.shootT;
  h.still = quiet ? Math.min(255, h.still + 1) : 0;
  if (h.kind === HERO.jarl) printWall(w, i, h);
  else if (h.kind === HERO.coach && h.act === ACT.free) whistle(w, i, h);
}

function printWall(w: World, i: number, h: Hero): void {
  const t = w.tune.wall;
  if (h.still < steps(t.stillMs) || h.passiveT > 0) return;
  const x = h.x + h.face * 34;
  if (x < 20 || x > w.room.width - 20 || !solid(w, x, h.y, t.width / 2)) return;
  h.passiveT = steps(t.restMs);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.wall || z.owner !== i);
  w.zones.push({ id: w.id(), kind: ZONE.wall, owner: i, x, y: h.y, w: t.width, h: t.height, t: 0, life: steps(t.lastMs), hp: t.health });
  w.emit('print', x, h.y, i, h.face);
}

/** Is there floor under the whole wall? */
function solid(w: World, x: number, y: number, half: number): boolean {
  return y === FLOOR || w.room.platforms.some((p) => p.y === y && x - half >= p.x && x + half <= p.x + p.w);
}

function whistle(w: World, i: number, h: Hero): void {
  if (h.passiveT > 0) return;
  const t = w.tune.whistle;
  let best: Foe | undefined;
  for (const f of w.foes) {
    if (!alive(f) || f.mark > 0 || Math.abs(f.x - h.x) > t.range) continue;
    if (!best || f.hp > best.hp) best = f;
  }
  if (!best) return;
  best.mark = steps(t.lastMs);
  h.passiveT = steps(t.everyMs);
  w.emit('whistle', best.x, best.y - 40, i);
}
