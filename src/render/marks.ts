import { ACT, ZONE } from '../sim/state';
import { statsOf } from '../sim/stats';
import type { World } from '../sim/world';
import { calmAt, campAt } from '../sim/zones';
import { FOE_SIZE } from '../sim/body';
import type { Put } from './cast';

export const SLOW_TINT = 0x9fd0ff;

/** The ring on the ground, drawn over the blanket and under everybody. */
export function campRings(w: World, put: Put): void {
  for (const z of w.zones) if (z.kind === ZONE.camp && z.life - z.t > 50) put('ring', Math.floor(z.t / 8) % 4, z.x, z.y + 2);
}

/** Green plus signs rise from friends who are healing. Blue arrows sink over foes who are slowed. */
export function campMarks(w: World, put: Put, frame: (sheet: string, clip: string, t: number) => number): void {
  const time = w.run.tick;
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || h.hp >= statsOf(w.tune, h.kind).health || !campAt(w, h)) return;
    for (let k = 0; k < 3; k++) {
      const t = (time + k * 18 + i * 7) % 54;
      put('fx', frame('fx', 'plus', 0), h.x + [-15, 13, -2][k]!, h.y - 26 - t * 0.7);
    }
  });
  for (const f of w.foes) if (calmAt(w, f.x, f.y) < 1) put('fx', frame('fx', 'slow', time), f.x, f.y - (FOE_SIZE[f.kind]?.high ?? 24) - 12);
}
