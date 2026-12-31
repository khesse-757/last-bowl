import { FLOOR } from '../../rooms';
import { ZONE } from '../../state';
import type { World } from '../../world';
import { zonesOf } from '../kit';
import { slabs } from './flights';
import { MIDDLE, MOVES, OWN, RISES } from './plan';
import { talk, TALK } from './voice';

/** The street lamps, from left to right. They go out one by one. */
export const LAMPS = [60, 190, 320, 450, 580, 700] as const;

/** Ten seconds. It keeps rising, and then it looks for you. */
export function rises(w: World): void {
  const { partT: t } = w.run;
  LAMPS.forEach((x, n) => {
    if (t === RISES.lamps + n * RISES.each) w.emit('lampout', x, 150, -1, n);
  });
  if (t === MOVES.goes) w.emit('snap', MOVES.x, MOVES.y + 90);
  if (t === MOVES.hits) w.emit('gurgle', MOVES.x, MOVES.y, -1, 40);
  if (t === RISES.curve) w.emit('rumble', MIDDLE, 60);
  for (const n of [250, 330, 400]) if (t === n) w.emit('rattle', MIDDLE, 120, -1, Math.round((n - 170) / 80));
  if (t === RISES.opens) w.emit('eyeopen', MIDDLE, 80);
  if (t === RISES.finds) {
    w.emit('finds', MIDDLE, 80);
    w.emit('hush', MIDDLE, FLOOR);
  }
  if (t === RISES.name) w.emit('moonrise', MIDDLE, 80);
  if (t === RISES.name + 44) talk(w, TALK.rises[0]);
  for (const h of w.heroes)
    if (h.on && h.grounded && t > RISES.curve) Object.assign(h, { vx: h.vx * 0.9, face: Math.sign(MIDDLE - h.x) || 1 });
}

/** It breathes in, and the street goes with it. */
export function breath(w: World): void {
  const { partT } = w.run;
  if (partT === 1) talk(w, TALK.breath[0]);
  if (partT === 10) w.emit('hush', MIDDLE, FLOOR);
  if (partT === 40) w.emit('rumble', MIDDLE, FLOOR);
  if (partT === 60) w.emit('inhale', MIDDLE, 60);
  // what fell off the moon goes back down through the street
  for (const z of zonesOf(w, ZONE.plat)) if (z.owner >= OWN.slab && z.owner < OWN.hole && partT > 20) z.y += (partT - 20) * 0.11;
  slabs(w, partT);
}
