import { FLOOR } from '../../rooms';
import { ACT, FOE, MODE, ZONE, type Zone } from '../../state';
import type { World } from '../../world';
import { zone, zonesOf } from '../kit';
import { peace } from '../peace';
import { pieces } from './now';
import { BOWL, BOYZ } from './plan';

/** Whoever is not here tonight comes anyway: one for every piece of the mask that is left. */
export function missing(w: World): number[] {
  const here = w.heroes.filter((h) => h.on).map((h) => h.kind);
  return [0, 1, 2, 3].filter((k) => !here.includes(k)).slice(0, Math.max(0, 4 - here.length));
}
export const boyzOf = (w: World): Zone | undefined => zonesOf(w, ZONE.boyz)[0];
/** Where the `n`th of them lands: left, right, and in the middle. */
export const SPOTS = [292, 468, 380] as const;

export function openBoyz(w: World): void {
  zone(w, ZONE.boyz, BOWL.x, FLOOR, missing(w).length, pieces(w));
  // nothing else matters now
  for (const f of w.foes) if (f.kind < FOE.lever) w.emit('poof', f.x, f.y - 14);
  w.foes = w.foes.filter((f) => f.kind >= FOE.lever);
  for (const f of w.foes) Object.assign(f, { mode: MODE.calm, t: 99 });
  w.missiles = [];
  w.zones = w.zones.filter((z) => ![ZONE.beam, ZONE.clap, ZONE.sky, ZONE.mold, ZONE.clash].some((k) => k === z.kind));
  w.emit('timestop', BOWL.x, BOWL.y);
}

/** Time stands still, and only they move. True when the last one has landed his. */
export function stepBoyz(w: World, z: Zone): boolean {
  peace(w);
  for (const h of w.heroes)
    if (h.on)
      Object.assign(h, {
        vx: 0,
        vy: 0,
        act: ACT.free,
        freeze: 3,
        jumpBuf: 0,
        smashBuf: 0,
        specialBuf: 0,
        supportBuf: 0,
        shootBuf: 0,
        charge: 0,
        combo: 0,
      });
  const n = Math.floor((z.t - BOYZ.still) / BOYZ.each);
  const at = z.t - BOYZ.still - n * BOYZ.each;
  const who = missing(w)[n];
  const x = SPOTS[n % SPOTS.length]!;
  if (z.t >= BOYZ.still && who !== undefined) {
    if (at === 0) w.emit('cameo', x, FLOOR, -1, who, x > BOWL.x ? -1 : 1);
    if (at === BOYZ.hits) {
      w.emit('cameohit', x, FLOOR, -1, who, x > BOWL.x ? -1 : 1);
      w.emit('maskbreak', BOWL.x, BOWL.y - 10, -1, z.h + n + 1, who);
      w.emit('shake', BOWL.x, FLOOR, -1, 8 + n * 3, 0);
    }
  }
  return z.t >= BOYZ.still + missing(w).length * BOYZ.each + BOYZ.ends;
}
