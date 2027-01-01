import { HERO_SIZE, heroHigh, standBelow } from './body';
import { hurtHero } from './combat';
import { holdsZone } from './fair';
import { stepLiving } from './ink';
import { stepProp } from './props';
import { stepQuake } from './skyhammer';
import { PLACED } from './riders';
import { addSpecial } from './special';
import { stepCar } from './spider';
import { statsOf } from './stats';
import { ACT, CAUSE, ZONE, type Hero, type Zone } from './state';
import { pps } from './tuning';
import type { World } from './world';

/** Things that sit in the lane for a while: scent, camps and printed walls. */
export function stepZones(w: World): void {
  for (const z of w.zones) {
    if (!holdsZone(w, z)) z.t++;
    if (PLACED.includes(z.kind)) settle(w, z);
    if (z.kind === ZONE.scent) scent(w, z);
    else if (z.kind === ZONE.camp) camp(w, z);
    else if (z.kind === ZONE.car) stepCar(w, z);
    else if (z.kind === ZONE.quake) stepQuake(w, z);
    else if (z.kind === ZONE.foam) foam(w, z);
    else if (z.kind >= ZONE.spring) stepProp(w, z);
    else if (z.kind >= ZONE.crane && z.kind <= ZONE.petals) stepLiving(w, z);
  }
  w.zones = w.zones.filter((z) => {
    if (z.kind === ZONE.wall && (z.hp <= 0 || z.t >= z.life)) {
      w.emit('wallbreak', z.x, z.y - z.h / 2, z.owner, z.hp <= 0 ? 1 : 0);
      return false;
    }
    return z.t < z.life;
  });
}

/** The floor under it broke or drove away: down it goes, and into the deep it goes for good. */
function settle(w: World, z: Zone): void {
  const ground = standBelow(w, z.x, z.y);
  if (ground - z.y <= 1.5) return;
  z.y = Math.min(ground, z.y + 5);
  if (ground - z.y > 220) z.life = Math.min(z.life, z.t + 40);
}

function scent(w: World, z: Zone): void {
  if (z.t < 6) return;
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down) return;
    const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
    if (Math.abs(h.x - z.x) > z.w / 2 + half - 4 || h.y < z.y - z.h || h.y - heroHigh(w, h) >= z.y - w.tune.cologne.clearance) return;
    const damage = w.tune.cologne.sprayDamage;
    // the first puff out of the bottle stings, after that it is just unpleasant
    if (z.t < 14) hurtHero(w, i, damage, Math.sign(h.x - z.x) || 1, false, CAUSE.cloud);
    else if (z.t % 36 === 0 && hurtHero(w, i, damage * 0.6, 1, true, CAUSE.cloud) && !h.coughT) {
      h.coughT = 70;
      w.emit('cough', h.x, h.y - 34, i);
    }
  });
}

/** It spreads first and burns after that. Anybody with both feet in it feels it. */
function foam(w: World, z: Zone): void {
  // a wave runs to the wall, a puddle stays
  if (z.owner === 1 && z.t > 10) z.x += z.hp * 4;
  if (z.t < 14 || z.life - z.t < 16) return;
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && Math.abs(h.x - z.x) < z.w / 2 && h.y > z.y - 5 && h.y < z.y + 4)
      hurtHero(w, i, w.tune.washer.foam, z.hp || 1, false, CAUSE.foam);
  });
}

function camp(w: World, z: Zone): void {
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - z.x) > z.w / 2 || h.y < z.y - z.h) return;
    const healed = Math.min(
      statsOf(w.tune, h.kind).health - h.hp,
      pps(w.tune.camp.healPerSecond) * (w.heroes[z.owner] === h ? w.tune.camp.own : 1),
    );
    h.hp += healed;
    if (i !== z.owner) addSpecial(w, z.owner, healed * w.tune.special.perHeal);
  });
}

/** The camp somebody is standing in, if any. */
export const campAt = (w: World, h: Hero): Zone | undefined =>
  w.zones.find((z) => z.kind === ZONE.camp && Math.abs(h.x - z.x) <= z.w / 2 && h.y >= z.y - z.h);

/** Foes wade through a camp slowly. */
export function calmAt(w: World, x: number, y: number): number {
  const inside = w.zones.some((z) => z.kind === ZONE.camp && Math.abs(x - z.x) < z.w / 2 && y > z.y - z.h);
  return inside ? w.tune.camp.slow : 1;
}

/** Something ran into a wall. Enough of that and it falls. */
export function hitWall(w: World, z: Zone, damage: number): void {
  z.hp -= damage;
  // a wall that takes a hit took it for somebody
  if (w.crew > 1) addSpecial(w, z.owner, damage * w.tune.special.perWall);
  w.emit('wallhit', z.x, z.y - z.h / 2, z.owner, damage);
}

/** The printed wall standing in the way of something moving along the ground, if any. */
export function wallAhead(w: World, x: number, y: number, half: number, vx: number): Zone | undefined {
  return w.zones.find(
    (z) => z.kind === ZONE.wall && z.t > 6 && y > z.y - z.h + 4 && y <= z.y + 4 && Math.abs(z.x - x) < z.w / 2 + half && (z.x - x) * vx > 0,
  );
}
