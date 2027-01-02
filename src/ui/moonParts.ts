import { STEP } from '../sim/scenes/finale';
import { gunsOf } from '../sim/scenes/blue/guns';
import { clampsOf, isOpen } from '../sim/scenes/blue/inside';
import type { Desk } from './desk';
import type { World } from '../sim/world';

/** Four guns, then four strings. They break, and that is all there is to know about how it is doing. */
export function moonParts(
  desk: Desk,
  g: CanvasRenderingContext2D,
  w: World,
  top: number,
  mid = Math.round(desk.width / 2),
  column = false,
): void {
  const { part, tick } = w.run;
  const guns = part === STEP.siege;
  if (!guns && part !== STEP.inside && part !== STEP.deeper) return;
  const all = guns ? gunsOf(w) : clampsOf(w);
  desk.put('parts', column ? { x: mid - 1, y: top - 4, w: 20, h: 76 } : { x: mid - 47, y: top - 4, w: 92, h: 20 });
  for (let n = 0; n < 4; n++) {
    const f = all.find((o) => o.tag === (guns ? n + 1 : n));
    const x = column ? mid : mid - 46 + n * 24;
    const y = column ? top + n * 19 : top;
    const box = (dx: number, dy: number, wide: number, high: number, color: string) => {
      g.fillStyle = color;
      g.fillRect(x + dx, y + dy, wide, high);
    };
    box(-1, -1, 20, 14, '#120b2b');
    if (!f) {
      // two halves that do not fit any more
      box(1, 2, 6, 8, '#3a3358');
      box(11, 4, 6, 7, '#3a3358');
      box(8, 1, 1, 10, '#ff5f6b');
      continue;
    }
    const left = Math.max(0, f.hp / f.max);
    const open = guns || isOpen(w, f);
    const hot = open && f.flash > 0;
    if (guns) {
      box(2, 0, 14, 12, hot ? '#ffffff' : '#5a86dc');
      box(5, 3, 8, 6, '#18205c');
      box(7, 4, 4, 4, tick % 30 < 15 ? '#a8d4ff' : '#7fd0ff');
    } else {
      box(8, -3, 2, 6, open ? '#ffe27a' : '#7a6a50');
      box(3, 3, 12, 8, hot ? '#ffffff' : open ? '#ffc145' : '#7a6a50');
    }
    box(2, 13, Math.round(14 * left), 2, open ? '#ff5f6b' : '#5a4a60');
  }
}
