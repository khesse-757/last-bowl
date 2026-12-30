import { pieces } from '../../sim/body';
import { ROOF } from '../../sim/scenes/escapeMap';
import { block, truck } from './setsRoad';
import { cheese, stoop } from './setsLate';
import type { Paint } from './setKit';

/** The back of a brick building at night. */
const escape: Paint = (to, w) => {
  // only the rows near somebody, the rest is off the screen anyway
  const mine = w.heroes.filter((h, i) => h.on && ((w.run.people || 1) >> i) & 1).map((h) => h.y);
  const eye = mine.reduce((a, b) => a + b, 0) / Math.max(1, mine.length);
  to.box(-200, eye - 400, 890, 900, 0x1a1230);
  to.box(0, Math.max(ROOF, eye - 400), 490, 900, 0x4a2c4e);
  for (let y = Math.floor((eye - 320) / 20) * 20; y < eye + 320; y += 20) {
    if (y < ROOF) continue;
    for (let x = (y / 20) % 2 ? 10 : 34; x < 480; x += 48) to.box(x, y, 26, 2, 0x5c3a5e);
  }
  // rails, so the landings look like a fire escape
  for (const p of w.room.platforms) {
    if (Math.abs(p.y - eye) > 330 || (p.look !== 'metal' && p.look !== 'plate')) continue;
    // the railing went down with the boards
    for (const o of pieces(w, p)) {
      for (let x = o.x + 4; x < o.x + o.w - 6; x += 14) to.box(x, p.y - 15, 1, 15, 0x7a6a9a);
      to.box(o.x, p.y - 16, o.w - (o.x + o.w < p.x + p.w ? 8 : 0), 1, 0x7a6a9a);
    }
  }
};

/** What stands behind everybody, by scene number. Rough on purpose: Gate 2.7 draws the ones that were fun. */
export const SETS: readonly (Paint | undefined)[] = [undefined, undefined, undefined, escape, undefined, truck, block, stoop, cheese];
