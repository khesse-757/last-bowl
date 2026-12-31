import { FLOOR } from '../../sim/rooms';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';

/** Mold in front of everybody's knees. The big ones have a mouth, and they are hungry too. */
export function blueFront(w: World, put: Put, clip: ClipOf): void {
  const { tick } = w.run;
  for (const z of zonesOf(w, ZONE.mold)) {
    // what a beam leaves behind only burns for a while
    if (z.owner) {
      const left = z.life - z.t;
      if (left > 30 || tick % 6 < 3) put('moldfog', frameAt(clip('moldfog', 'small'), tick + z.id * 9), z.x, z.y + 3, { alpha: 0.92 });
      continue;
    }
    const grows = Math.min(1, (z.t + 8) / 48);
    const many = Math.max(1, Math.round((z.w / 26) * grows));
    for (let row = z.h > 50 ? 1 : 0; row >= 0; row--)
      for (let i = 0; i < many - row; i++) {
        const x = z.x - ((many - row - 1) * 26) / 2 + i * 26 + Math.sin(tick * 0.03 + i * 2) * 3;
        const big = grows === 1 && (i + row) % 2 === 0;
        const y = z.y + 3 - row * 24 + Math.sin(tick * 0.05 + i) * 1.5;
        put('moldfog', frameAt(clip('moldfog', big ? 'big' : 'small'), tick + i * 11 + z.id * 5), x, y, { alpha: 0.92 });
      }
  }
  if (w.run.part === STEP.breath)
    for (let i = 0; i < 40; i++) {
      const u = ((w.run.partT * (3 + (i % 4)) + i * 43) % 300) / 300;
      put('fx', frameAt(clip('fx', 'dust'), i * 3), 380 + ((i * 137) % 700) - 350, FLOOR - u * 290, {
        alpha: 0.7 * (1 - u) + 0.1,
        tint: 0xa8d4ff,
      });
    }
}
