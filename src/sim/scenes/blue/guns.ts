import { ACT, FOE, MISSILE, MODE, ZONE, type Foe } from '../../state';
import type { World } from '../../world';
import { might, thing, things, zone, zonesOf } from '../kit';
import { GUNS, OWN, rindAt, SLAB_FALLS, SLABS, TOLL } from './plan';
import { stuck } from './weapons';

export const gunsOf = (w: World): Foe[] => things(w, FOE.gun);
/** More friends, more cheese. */
export const thick = (w: World): number => TOLL.hp * (1 + (might(w) - 1) * 0.85);

export function putGuns(w: World): void {
  GUNS.forEach((x, n) => Object.assign(thing(w, FOE.gun, x, rindAt(x), thick(w), n + 1), { grounded: 0 }));
}

/** What a hit on a gun or a clamp is worth. Its own things cost it a lot, your fists nearly nothing, unless it sits on the street. */
export function toll(w: World, f: Foe, from: string): number {
  if (from === 'beam') return 1;
  if (from === 'back') return (f.max * TOLL.curd) / w.tune.missiles.damage;
  if (from === 'signature') return TOLL.big;
  return stuck(w) ? TOLL.stuck : TOLL.fist;
}

/** The first two leave something to stand on, the third one leaves a hole. */
export function tear(w: World, broken: number): void {
  const slab = SLABS[broken - 1];
  if (!slab) return;
  const [x, y, wide] = slab;
  // it has no width while it falls, so nobody stands on it in the air
  zone(w, ZONE.plat, x, 40, -wide, y, { owner: broken === 3 ? OWN.hole : OWN.slab + broken, hp: 0 });
  w.emit('rindfall', x, 60, -1, broken);
}

export const holeOf = (w: World): { x: number; w: number } | undefined => zonesOf(w, ZONE.plat, OWN.hole).find((z) => z.hp > 0);

export function stepSlabs(w: World, crush: (x: number, wide: number) => void): void {
  for (const z of w.zones) {
    if (z.kind !== ZONE.plat || z.owner < OWN.slab || z.owner > OWN.hole || z.hp) continue;
    const u = Math.min(1, z.t / SLAB_FALLS);
    z.y = 40 + (z.h - 40) * u * u;
    if (u < 1) continue;
    w.emit('slam', z.x, z.y, -1, 4);
    w.emit('cratebreak', z.x, z.y);
    crush(z.x, -z.w);
    // a hole stays without a width, `h` remembers how wide it is
    if (z.owner === OWN.hole) Object.assign(z, { hp: 1, h: -z.w, y: 900 });
    else Object.assign(z, { hp: 1, w: -z.w, h: 10 });
  }
}

/** Somebody in the street cheers, and that helps. */
export function cheered(w: World): void {
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down) return;
    h.hp = Math.min(100, h.hp + TOLL.cheer);
    w.emit('heal', h.x, h.y - 30, i, TOLL.cheer);
  });
}

/** Curds that belong to a gun that is gone go to the next one. */
export const flying = (w: World): number => w.missiles.filter((m) => m.kind === MISSILE.curd && !m.back).length;
export const glows = (f: Foe): boolean => f.mode === MODE.warn;
