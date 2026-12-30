import { FLOOR } from '../../sim/rooms';
import { PHASE } from '../../sim/state';
import { PAINT } from './props';
import { exit, seen, type Paint } from './setKit';
import { HOLES } from '../../sim/scenes/block';
import { deckOf, right } from '../../sim/scenes/convoy';

/** The convoy itself is drawn in `convoySet.ts`. When it has stopped, the door to the cab opens. */
export const truck: Paint = (to, w) => {
  if (w.run.phase === PHASE.done) exit(to, right(deckOf(w)) - 26, deckOf(w).y);
};

export const block: Paint = (to, w) => {
  // three houses with the front taken off, so you can see who is in there
  for (const [x, top, width] of [
    [70, 40, 350],
    [550, 94, 320],
    [1000, 40, 420],
  ] as const) {
    to.box(x - 4, top - 22, width + 8, FLOOR - top + 22, PAINT.ink);
    to.box(x, top - 18, width, FLOOR - top + 18, 0x3d2a52);
    to.box(x - 8, top - 26, width + 16, 7, 0x8f1c34);
    for (let y = top - 6; y < FLOOR - 40; y += 54) for (let k = x + 60; k < x + width - 40; k += 96) to.box(k, y, 24, 26, 0x6a4a8a);
  }
  if (w.run.a) exit(to, w.run.a);
  for (const h of HOLES) {
    const busy = seen(w, h.x);
    if (h.y === FLOOR) {
      to.box(h.x - 18, FLOOR + 1, 36, 5, PAINT.ink);
      to.block(h.x - 16 + (busy ? 22 : 0), FLOOR - 2, 32, 3, PAINT.steel, PAINT.steelTop);
    } else {
      to.block(h.x - 13, h.y - 40, 26, 40, PAINT.wood, PAINT.woodTop);
      if (busy) to.box(h.x - 9, h.y - 36, 18, 36, PAINT.ink);
    }
  }
};
