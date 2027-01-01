import { FLOOR } from '../sim/rooms';
import { SOCK, stageOf, STORM } from '../sim/scenes/storm';
import { FOE, MODE } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';

/** The light of the street after every gong. */
const LIGHT = [0, 0xff2a5c, 0x2a3cff, 0x9a2aff, 0xff4a1a] as const;

/** Behind everybody: the color of this stage, and where the red ones are going to land. */
export function stormBack(to: Flat, w: World, left: number, top: number, width: number, calm: boolean): void {
  const stage = stageOf(w);
  const { partT, part, tick } = w.run;
  if (stage && part === STORM.on) {
    const color = LIGHT[stage] ?? 0;
    // the last ten seconds breathe, but never flash
    const beat = stage > 3 && !calm ? 0.05 * Math.sin(partT * 0.12) : 0;
    for (let n = 0; n < 5; n++) to.box(left - 4, top + n * 46, width + 8, 46, color, 0.24 - n * 0.035 + beat);
  }
  for (const f of w.foes) {
    if (f.kind !== FOE.sock || f.tag !== SOCK.red || (f.mode !== MODE.warn && f.mode !== MODE.act)) continue;
    const hot = tick % 12 < 6;
    to.box(f.rest - 20, FLOOR - 1, 40, 4, hot ? 0xff8a6a : 0xff2a3c, 0.95);
    to.box(f.rest - 14, FLOOR, 28, 2, 0xfff6d8, hot ? 0.8 : 0.3);
    // a dotted line from the sock to the spot
    const n = 9;
    for (let i = 1; i < n; i++) {
      const u = (i + (tick % 16) / 16) / n;
      to.box(f.x + (f.rest - f.x) * u - 1, f.y - 12 + (FLOOR - f.y + 12) * u, 3, 3, 0xff5f6b, 0.75);
    }
  }
}

/** What color a sock is in a storm, if it is a special one. */
export const sockTint = (w: World, kind: number, tag: number): number | undefined =>
  w.room.out && kind === FOE.sock ? [undefined, 0xff6a6a, 0xffd23d][tag] : undefined;
export const sockRim = (w: World, kind: number, tag: number, tick: number): number | undefined =>
  w.room.out && kind === FOE.sock && tag === SOCK.gold ? (tick % 10 < 5 ? 0xffffff : 0xffe27a) : undefined;
