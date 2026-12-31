import { hurtHero } from '../../combat';
import { lob } from '../../missiles';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, FOE, HERO, MISSILE, PICKUP, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { spawnIn, up, zone, zonesOf } from '../kit';
import { STEP } from '../finale';
import { MET, MIDDLE, MOLD, SLAM, SWAT } from './plan';

/** Blue cheese curds, as big as heads. The first one is for you, the others are for where you are going. */
export function curds(w: World, from: Foe | { id: number; x: number; y: number }, many: number): void {
  const crew = up(w);
  for (let n = 0; n < many; n++) {
    const h = crew[n % Math.max(1, crew.length)];
    const at = (h?.x ?? MIDDLE) + (n ? (n % 2 ? 1 : -1) * (54 + n * 22) : (h?.vx ?? 0) * 20);
    lob(w, MISSILE.curd, from.id, from.x, from.y - 6, Math.max(50, Math.min(710, at)), FLOOR, 74 + n * 14);
  }
  w.emit('lob', from.x, from.y, -1, 0, 1);
}

/** Whoever stays up on his cards gets one all to himself. The floor is not the only place that is dangerous. */
export function swat(w: World): void {
  if (w.run.tick % (SWAT.every * Math.min(2, w.crew))) return;
  for (const h of up(w).filter((o) => o.fly)) {
    const outside = w.run.part === STEP.surface;
    const x = outside ? Math.min(h.x + 330, 800) : MIDDLE;
    const y = outside ? h.y - 30 : FLOOR - 70;
    if (Math.abs(x - h.x) < 50) continue;
    lob(w, MISSILE.curd, 0, x, y, h.x + h.vx * SWAT.air * 0.6, h.y - 16, SWAT.air);
    w.emit('lob', x, y, -1, 0, 1);
  }
}

/** Who is in the pods, wave after wave. A can among them is a present. */
const { sock, cologne, rat, bug, can, duster } = FOE;
export const PODS = [
  [sock, sock, can],
  [sock, rat, sock],
  [bug, sock, sock],
  [cologne, sock, can],
  [duster, sock, sock],
] as const;
export function pods(w: World, from: { id: number; x: number; y: number }, wave: number, many: number): void {
  for (let n = 0; n < many; n++) {
    const at = 90 + ((wave * 211 + n * 290 + 60) % 580);
    lob(w, MISSILE.pod, 200 + ((wave + n) % PODS.length), from.x, from.y - 8, at, FLOOR, 92 + n * 16);
  }
  w.emit('podfall', from.x, from.y);
}
/** It bursts, and there they are, a little dizzy. */
export function hatch(w: World, x: number, y: number, which: number): void {
  const group = PODS[(which - 200 + PODS.length) % PODS.length] ?? PODS[0];
  w.emit('cratebreak', x, y);
  group.forEach((kind, k) => spawnIn(w, kind, x + (k - 1) * 10, y - 8, (k - 1) * 1.6, -3.4 - (k % 2)));
}

/** Blue fog out of a crater. It creeps after you, and it eats your fish cakes. */
export const puff = (w: World, x: number): Zone => {
  w.emit('moldpuff', x, FLOOR - 20);
  return zone(w, ZONE.mold, x, FLOOR, 92, 34, { life: MOLD.life, hp: 0 });
};

/** How far a laugh or a lantern reaches. One of them has to be enough: it is half a tank. */
const FRESH = 116;
/** Whatever a hero spends his gas on is bad for mold: a cloud, a belly laugh, a red car or a warm lantern. */
function airs(w: World, z: Zone): { x: number; owner: number } | undefined {
  const cloud = w.gas.puffs.find(
    (p) => p.age > 3 && Math.abs(p.x - z.x) < z.w / 2 + p.radius * 0.5 && p.y + p.radius > z.y - z.h && p.y < z.y + 12,
  );
  if (cloud) return cloud;
  const near = (x: number, reach: number): boolean => Math.abs(x - z.x) < z.w / 2 + reach;
  const i = w.heroes.findIndex((h) => h.on && h.kind === HERO.jarl && h.act === ACT.support && h.t > 12 && near(h.x, FRESH)); // prettier-ignore
  if (i >= 0) return { x: w.heroes[i]!.x, owner: i };
  const thing = w.zones.find((o) => (o.kind === ZONE.car && near(o.x, 30)) || (o.kind === ZONE.camp && o.t < 90 && near(o.x, FRESH)));
  return thing && { x: thing.x, owner: Math.max(0, thing.owner) };
}

/** `hp` of a patch that has had its gas. */
const DUST = 8;
export const crumbles = (z: Zone): boolean => z.hp === DUST;

/** Somebody hits it, or shoots into it. */
function pokes(w: World, z: Zone): number {
  const near = (x: number, y: number, reach: number): boolean => Math.abs(x - z.x) < z.w / 2 + reach && y > z.y - z.h - 20 && y <= z.y + 8;
  const i = w.heroes.findIndex((h) => h.on && h.act === ACT.melee && h.t === 5 && near(h.x + h.face * 16, h.y, 14));
  return i >= 0 ? i : (w.shots.find((s) => s.t < 30 && near(s.x, s.y, 0) && w.run.tick % 4 === 0)?.owner ?? -1);
}

export function stepMold(w: World): void {
  for (const z of zonesOf(w, ZONE.mold)) {
    if (z.t < (z.owner ? 4 : MOLD.warn)) continue;
    if (crumbles(z)) continue;
    // fight stink with stink: one good cloud, and all of it falls to dust
    const hit = airs(w, z);
    if (hit) {
      Object.assign(z, { hp: DUST, life: z.t + MOLD.dies });
      w.emit('moldclear', z.x, z.y - 8, hit.owner, Math.round(z.w));
      continue;
    }
    // fists do nothing at all, but they show you what does
    const who = pokes(w, z);
    if (who >= 0) w.emit('moldhint', z.x, z.y - z.h, who);
    if (!z.owner) {
      const crew = up(w);
      const h = crew.length ? crew.reduce((a, b) => (Math.abs(a.x - z.x) < Math.abs(b.x - z.x) ? a : b)) : undefined;
      if (h && z.hp !== 9) z.x += Math.sign(h.x - z.x) * Math.min(0.42, Math.abs(h.x - z.x));
      const eaten = w.pickups.filter((p) => p.kind !== PICKUP.topping && Math.abs(p.x - z.x) < z.w / 2 && p.y > z.y - z.h - 14);
      for (const p of eaten) w.emit('munch', p.x, p.y);
      if (eaten.length) w.pickups = w.pickups.filter((p) => !eaten.includes(p));
    }
    w.heroes.forEach((h, i) => {
      if (!h.on || h.act === ACT.down || Math.abs(h.x - z.x) > z.w / 2 + 2 || h.y < z.y - (z.owner ? 6 : z.h) || h.y > z.y + 6) return;
      if ((z.t + i * 7) % (z.owner ? 34 : 26)) return;
      if (hurtHero(w, i, MOLD.damage, 1, true, CAUSE.mold) && !h.coughT) {
        h.coughT = 70;
        w.emit('cough', h.x, h.y - 34, i);
      }
    });
  }
}

/** Down comes the sky. `x` and `w` of the zone are the bright gap. */
export function slam(w: World, gap: number, wide: number = SLAM.gap): Zone {
  // the first one takes its time
  const met = (w.run.firsts >> MET.slam) & 1;
  w.run.firsts |= 1 << MET.slam;
  w.emit('slamwarn', gap, 60, -1, met);
  return zone(w, ZONE.sky, gap, FLOOR, wide + (w.crew - 1) * 26, 0, { life: SLAM.gone, t: met ? SLAM.skip : 0 });
}
export const skyOf = (w: World): Zone | undefined => zonesOf(w, ZONE.sky)[0];
/** Stuck: it sits on the roofs, and its guns hang within reach. */
export const stuck = (w: World): boolean => {
  const z = skyOf(w);
  return !!z && z.t >= SLAM.down && z.t < SLAM.up;
};
/** How far the moon has come down right now. */
export function lowAt(t: number): number {
  const full = 140;
  if (t < SLAM.warn) return -14 * Math.min(1, Math.max(0, t - SLAM.skip) / 40);
  if (t < SLAM.down) return -14 + (full + 14) * ((t - SLAM.warn) / (SLAM.down - SLAM.warn)) ** 2;
  if (t < SLAM.sits) return full;
  if (t < SLAM.up) return SLAM.low + (full - SLAM.low) * Math.max(0, 1 - (t - SLAM.sits) / 26);
  return SLAM.low * Math.max(0, 1 - (t - SLAM.up) / (SLAM.gone - SLAM.up));
}
export function stepSky(w: World, landed: (z: Zone) => void): void {
  const z = skyOf(w);
  if (!z || z.t !== SLAM.down) return;
  w.emit('slam', z.x, FLOOR, -1, 6);
  w.emit('skydown', z.x, FLOOR);
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - z.x) < z.w / 2 + 3) return;
    hurtHero(w, i, SLAM.damage / (1 + (w.crew - 1) * 0.1), Math.sign(z.x - h.x) || 1, false, CAUSE.sky);
  });
  landed(z);
}
