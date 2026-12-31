import { standBelow } from './body';
import { alive } from './combat';
import { CHAI } from './pickups';
import { statsOf } from './stats';
import { ACT, HERO, PICKUP, ZONE, type Foe, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** JARL lays a wall when he stays crouched. SPIDER has chai for whoever looks tired. COACH whistles at whoever needs attention. */
export function stepPassive(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  if (h.passiveT > 0) h.passiveT--;
  if (h.kind === HERO.jarl) printWall(w, i, h);
  else if (h.kind === HERO.spider) thermos(w, i, h);
  else if (h.kind === HERO.coach && h.act === ACT.free) whistle(w, i, h);
}

function printWall(w: World, i: number, h: Hero): void {
  const t = w.tune.wall;
  // only a crouch of its own counts: no swinging, no shooting
  if (h.act !== ACT.free || h.shootT || h.crouch < steps(t.holdMs) || h.passiveT > 0) return;
  const x = h.x + h.face * 34;
  if (x < 20 || x > w.room.width - 20 || !h.grounded || Math.abs(standBelow(w, x, h.y) - h.y) > 1.5) return;
  h.passiveT = steps(t.restMs);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.wall || z.owner !== i);
  w.zones.push({ id: w.id(), kind: ZONE.wall, owner: i, x, y: h.y, w: t.width, h: t.height, t: 0, life: steps(t.lastMs), hp: t.health });
  w.emit('print', x, h.y, i, h.face);
}

/** Somebody in the crew is sitting on the ground. INK runs faster then. */
export const friendDown = (w: World): boolean => w.heroes.some((o) => o.on && o.act === ACT.down);

/** Now and then he tosses a thermos to whoever is hurt the most, himself included. */
function thermos(w: World, i: number, h: Hero): void {
  if (h.passiveT > 0 || h.act !== ACT.free) return;
  const t = w.tune.chai;
  const share = (o: Hero) => o.hp / statsOf(w.tune, o.kind).health;
  const tired = w.heroes.filter((o) => o.on && o.act !== ACT.down && share(o) < t.below && Math.abs(o.x - h.x) < 220);
  const who = tired.sort((a, b) => share(a) - share(b))[0];
  if (!who) return;
  h.passiveT = steps(t.everyMs);
  const far = who === h ? h.face * 46 : who.x - h.x;
  // up for a third of a second, down for another: enough to get there
  const pickup = { id: w.id(), kind: PICKUP.food, sub: CHAI, x: h.x, y: h.y - 44, vx: far / 44, vy: -3, t: 0, life: 900 };
  w.pickups.push(pickup);
  w.emit('chai', h.x, h.y - 40, i);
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
