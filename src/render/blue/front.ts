import { FLOOR } from '../../sim/rooms';
import { MOLD } from '../../sim/scenes/blue/plan';
import { crumbles } from '../../sim/scenes/blue/weapons';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE, type Zone } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';
import { standFront } from './stand';

/** Wide patches this close to the edge of the room go on up the wall. */
const WALLS = [96, 664] as const;

/** Mold: flat and fuzzy, and it creeps. It has no body, so nobody thinks he should punch it. */
function mold(w: World, z: Zone, put: Put, clip: ClipOf): void {
  const { tick } = w.run;
  const dust = crumbles(z) ? Math.min(2, Math.floor(((z.t - z.life + MOLD.dies) / MOLD.dies) * 3)) : -1;
  // what a beam leaves behind is only there for a while
  if (z.owner && dust < 0 && z.life - z.t < 30 && tick % 6 < 3) return;
  const grows = Math.min(1, (z.t + 8) / 48);
  const wide = z.w * (z.owner ? 1 : grows);
  const many = Math.max(1, Math.round(wide / 26));
  for (let i = 0; i < many; i++) {
    const x = z.x - ((many - 1) * 26) / 2 + i * 26;
    // every tile has a breath of its own, so the whole patch crawls
    const crawl = Math.sin(tick * 0.045 + i * 1.7) * 2.4;
    const k = (i * 2 + z.id) % 3;
    if (dust >= 0) put('moldmat', clip('moldmat', `d${k}`).frames[dust] ?? 0, x, z.y + 3 + dust);
    else put('moldmat', frameAt(clip('moldmat', `p${k}`), tick + i * 13), x + crawl, z.y + 3);
  }
  if (dust >= 0) return;
  // the big one climbs whatever it can reach
  if (z.hp === 9 || z.x - z.w / 2 < WALLS[0] || z.x + z.w / 2 > WALLS[1])
    for (let i = 0; i < Math.max(2, many - 3); i++)
      put('moldcreep', frameAt(clip('moldcreep', 'loop'), tick + i * 17), z.x + (i - (many - 4) / 2) * 34, z.y - (i % 2) * 5);
  // spores: they go up, they wobble, and they are gone
  for (let i = 0; i < many + 1; i++) {
    const u = ((tick * 0.6 + i * 37 + z.id * 5) % 90) / 90;
    put('fx', frameAt(clip('fx', 'dust'), 10 + i * 3), z.x + (((i * 47) % 100) / 100 - 0.5) * wide + Math.sin(tick * 0.05 + i * 2) * 5, z.y - 8 - u * 38, { alpha: 0.75 * (1 - u), tint: 0xa8ffe0 }); // prettier-ignore
  }
}

/** In front of everybody's knees. */
export function blueFront(w: World, put: Put, clip: ClipOf): void {
  for (const z of zonesOf(w, ZONE.mold)) mold(w, z, put, clip);
  if (w.run.part === STEP.stand) standFront(w, put, clip);
  if (w.run.part === STEP.breath)
    for (let i = 0; i < 40; i++) {
      const u = ((w.run.partT * (3 + (i % 4)) + i * 43) % 300) / 300;
      put('fx', frameAt(clip('fx', 'dust'), i * 3), 380 + ((i * 137) % 700) - 350, FLOOR - u * 290, {
        alpha: 0.7 * (1 - u) + 0.1,
        tint: 0xa8d4ff,
      });
    }
}
