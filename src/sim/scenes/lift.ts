import { spawnFoe } from '../enemies';
import { ACT, FOE, MODE, type Foe } from '../state';
import type { World } from '../world';
import { theCoo } from './bigCoo';
import { SHOOK } from './kit';

/** Everybody on, and up. In steps of the last walk of the rooftops. */
export const LIFT = { board: 50, high: 120 } as const;

/** Big Coo carries the crew off her roof. `t` counts from the moment they start to walk. */
export function liftOff(w: World, t: number): void {
  const f = theCoo(w);
  if (!f || t < LIFT.board) return;
  const u = t - LIFT.board;
  if (u === 0) w.emit('gust', f.x, f.y - 20, -1, 0, 1);
  if (u % 18 === 8) w.emit('gust', f.x, f.y - 20, -1, 0, 1);
  f.face = 1;
  f.vx = 1;
  f.x += Math.min(5.5, u * 0.09);
  f.y -= Math.min(3, u * 0.05);
  let n = 0;
  for (const h of w.heroes)
    if (h.on)
      Object.assign(h, {
        act: ACT.ride,
        t: 0,
        ride: 0,
        vx: 0,
        vy: 0,
        crouch: 0,
        face: 1,
        x: f.x - 30 + n++ * 15,
        y: f.y - 46 + (n % 2) * 3,
      });
}

/** The next scene begins under her: she lets go, and they land on the roof of a bus. */
export function dropped(w: World): void {
  const crew = w.heroes.filter((h) => h.on);
  crew.forEach((h, n) => Object.assign(h, { y: 54 - n * 9, vy: 0, grounded: 0 }));
  const x = crew.reduce((sum, h) => sum + h.x, 0) / Math.max(1, crew.length);
  Object.assign(spawnFoe(w, FOE.coo, x, 40), { tag: SHOOK, mode: MODE.calm, face: 1, grounded: 0, hp: 1 });
}
export function lands(f: Foe): void {
  f.vx = 1;
  f.x += 2 + f.t * 0.06;
  f.y -= 0.7;
}
/** Off to bed. */
export function gone(w: World): void {
  w.foes = w.foes.filter((f) => f.kind !== FOE.coo || f.x < w.room.width + 120);
}
