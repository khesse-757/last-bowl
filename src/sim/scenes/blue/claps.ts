import { hurtHero } from '../../combat';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, ZONE, type Zone } from '../../state';
import type { World } from '../../world';
import { up, zone, zonesOf } from '../kit';
import { fire } from './beam';
import { FROM } from './eyes';
import { BEAM, CLAP, STAND, SWEEP } from './plan';

/** Two hands, one on each side of somebody. They look at him for a moment, and then they do not. */
export function clap(w: World, x: number): Zone {
  const z = zone(w, ZONE.clap, x, FLOOR, CLAP.half * 2, CLAP.high, { life: CLAP.gone });
  w.emit('clapwarn', x, FLOOR - 40);
  return z;
}

export function stepClaps(w: World): void {
  for (const z of zonesOf(w, ZONE.clap)) {
    if (z.t < CLAP.locks) {
      const h = up(w).sort((a, b) => Math.abs(a.x - z.x) - Math.abs(b.x - z.x))[0];
      if (h) z.x += Math.max(-3, Math.min(3, (h.x - z.x) * 0.14));
    }
    if (z.t !== CLAP.meets) continue;
    w.emit('clapped', z.x, FLOOR - 34);
    w.emit('shake', z.x, FLOOR, -1, 6, 0);
    w.heroes.forEach((h, i) => {
      if (!h.on || h.act === ACT.down || Math.abs(h.x - z.x) > CLAP.half || h.y < FLOOR - CLAP.high) return;
      hurtHero(w, i, CLAP.damage, Math.sign(z.x - h.x) || 1, false, CAUSE.beam);
    });
  }
}

/** A beam that starts at one side of you and burns its way to the other. The floor shows how far. `x` is where it starts, `w` is where it is. */
export function sweep(w: World, eye: { x: number; y: number }, n: number): Zone {
  const h = up(w)[w.run.a % Math.max(1, up(w).length)];
  const dir = n ? -1 : 1;
  const from = Math.max(STAND.from + 10, Math.min(STAND.to - 10, (h?.x ?? eye.x) - (dir * SWEEP.wide) / 2));
  const z = fire(w, eye, SWEEP.tag + n, { x: from, y: FLOOR });
  z.life = BEAM.fires + SWEEP.burns;
  return z;
}
export const sweeps = (z: Zone): boolean => z.owner >= SWEEP.tag && z.owner < SWEEP.tag + 2;
/** Which eye a beam comes from, whether it sweeps or not. */
export const eyeOf = (z: Zone): number => (sweeps(z) ? z.owner - SWEEP.tag : z.owner - FROM);

export function stepSweeps(w: World): void {
  for (const z of zonesOf(w, ZONE.beam))
    if (sweeps(z) && !z.hp && z.t >= BEAM.fires) z.w += ((z.owner === SWEEP.tag ? 1 : -1) * SWEEP.wide) / SWEEP.burns;
}

/** The part of the floor that is going to hurt, from and to, or nothing. The drawing and the robots both read this. */
export function redFloor(w: World): { from: number; to: number; left: number; high: number }[] {
  const out = zonesOf(w, ZONE.clap)
    .filter((z) => z.t <= CLAP.meets)
    .map((z) => ({ from: z.x - CLAP.half, to: z.x + CLAP.half, left: 1 - z.t / CLAP.meets, high: CLAP.high as number }));
  for (const z of zonesOf(w, ZONE.beam)) {
    if (!sweeps(z) || z.hp) continue;
    const dir = z.owner === SWEEP.tag ? 1 : -1;
    const rest = z.t < BEAM.fires ? SWEEP.wide : SWEEP.wide * (1 - (z.t - BEAM.fires) / SWEEP.burns);
    const end = z.w + dir * rest;
    out.push({ from: Math.min(z.w, end) - 14, to: Math.max(z.w, end) + 14, left: Math.max(0, 1 - z.t / BEAM.fires), high: 999 });
  }
  return out;
}
