import { FOE_SIZE } from '../sim/body';
import { aimedAt } from '../sim/aim';
import { ACT } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import { CLOUDS } from './gasView';

/** Four small corners around whoever the next shot goes to. Only for the people at this screen. */
export function aimMarks(to: Flat, w: World): void {
  w.heroes.forEach((h, i) => {
    if (!h.on || !(((w.run.people || 1) >> i) & 1) || (h.act !== ACT.free && h.act !== ACT.melee)) return;
    const f = aimedAt(w, i, h.held);
    if (!f) return;
    const { half, high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    // it closes in while he shoots
    const out = (h.shootT > 0 || h.charge > 0 ? 3 : 6) + Math.round(Math.sin(w.run.tick * 0.14));
    const color = CLOUDS[h.kind] ?? 0xffffff;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = f.x + sx * (half + out);
        const y = f.y - high / 2 + sy * (high / 2 + out - 2);
        to.box(x - (sx > 0 ? 5 : 0) - 1, y - 1, 7, 3, 0x120a20);
        to.box(x - 1, y - (sy > 0 ? 5 : 0) - 1, 3, 7, 0x120a20);
        to.box(x - (sx > 0 ? 4 : 0), y, 5, 1, color);
        to.box(x, y - (sy > 0 ? 4 : 0), 1, 5, color);
      }
  });
}
