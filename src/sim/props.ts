import { floorAt, HERO_SIZE, heroHigh } from './body';
import { hurtHero } from './combat';
import { BTN } from './input';
import { FIRST, first } from './scenes/kit';
import { ACT, CAUSE, FOE, HERO, ZONE, type Hero, type Zone } from './state';
import type { World } from './world';

/** Awnings, laundry lines, fans and flying plates: the furniture of a scene. */
export function stepProp(w: World, z: Zone): void {
  if (z.kind === ZONE.spring) spring(w, z);
  else if (z.kind === ZONE.fan) fan(w, z);
  else if (z.kind === ZONE.hazard) hazard(w, z);
}

const awake = (h: Hero): boolean => !!h.on && h.act !== ACT.down && h.act !== ACT.ledge && h.act !== ACT.ride && h.act !== ACT.signature;

/** Land on it and it throws you. `hp` is how fast. Down goes through. */
function spring(w: World, z: Zone): void {
  if (z.life < 60000) z.life = 60000;
  w.heroes.forEach((h, i) => {
    if (!awake(h) || h.fly || h.vy < 0.6 || h.held & BTN.down || Math.abs(h.x - z.x) > z.w / 2 + 6) return;
    if (h.y < z.y - 1 || h.y - h.vy > z.y + 4) return;
    // a laundry line counts as somewhere he stood
    if (z.owner === 1) Object.assign(h, { homeX: z.x, homeY: z.y });
    // JARL is a lot of JARL
    Object.assign(h, {
      y: z.y,
      vy: -z.hp * (h.kind === HERO.jarl ? 1.06 : 1),
      grounded: 0,
      canCut: 0,
      airUsed: 0,
      act: ACT.free,
      combo: 0,
    });
    first(w, FIRST.spring, i);
    w.emit('spring', z.x, z.y, i, z.id);
  });
}

/** Warm air from an air conditioner. Stand in it and up you go. */
function fan(w: World, z: Zone): void {
  w.heroes.forEach((h, i) => {
    if (!awake(h) || Math.abs(h.x - z.x) > z.w / 2 || h.y > z.y + 2 || h.y < z.y - z.h) return;
    h.vy = Math.max(h.vy - 0.62, -z.hp);
    h.grounded = h.canCut = 0;
    h.airUsed = 0;
    first(w, FIRST.fan, i);
  });
}

/** Something that flies through the scene and hurts. `hp` is its speed, and a solid thing breaks it. `owner` says what it is. */
function hazard(w: World, z: Zone): void {
  z.x += z.hp;
  // crumbs fall, after their shadow has been on the ground for a moment
  if ((z.owner === 5 || z.owner === 10) && z.t > 55) z.y += 6;
  if ((z.owner === 5 || z.owner === 10) && z.y > floorAt(w, z.x)) {
    z.t = z.life;
    return w.emit('crash', z.x, z.y);
  }
  const stop =
    z.owner === 1 &&
    w.zones.some((o) => o.kind === ZONE.solid && Math.abs(o.x - z.x) < (o.w + z.w) / 2 && z.y > o.y - o.h && z.y - z.h < o.y);
  if (stop) {
    z.t = z.life;
    w.emit('crash', z.x, z.y);
    return;
  }
  w.heroes.forEach((h, i) => {
    if (!awake(h)) return;
    const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
    if (Math.abs(h.x - z.x) > z.w / 2 + half - 3 || h.y - heroHigh(w, h) > z.y || h.y < z.y - z.h) return;
    if (
      hurtHero(
        w,
        i,
        w.tune.scenes.hazard,
        Math.sign(z.hp) || 1,
        false,
        z.owner === 1
          ? CAUSE.plate
          : z.owner === 5
            ? CAUSE.crumb
            : z.owner === 8
              ? FOE.champ
              : z.owner === 9
                ? FOE.moon
                : z.owner === 10
                  ? FOE.coo
                  : CAUSE.sign,
      ) &&
      z.owner === 1
    ) {
      z.t = z.life;
      w.emit('crash', z.x, z.y);
    }
  });
}
