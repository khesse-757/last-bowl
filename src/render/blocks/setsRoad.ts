import { FLOOR } from '../../sim/rooms';
import { PART } from '../../sim/scenes/block';
import { RING } from '../../sim/scenes/champ';
import { PHASE } from '../../sim/state';
import { tires } from '../tires';
import { exit, type Paint } from './setKit';
import { deckOf, right } from '../../sim/scenes/convoy';

/** Where the gym begins. */
const GYM = 1492;

/** The convoy itself is drawn in `convoySet.ts`. When it has stopped, the door to the cab opens. */
export const truck: Paint = (to, w) => {
  tires(w, (...b) => to.box(...b));
  if (w.run.phase === PHASE.done) exit(to, right(deckOf(w)) - 26, deckOf(w).y);
};

/** The houses are painted. This is the shutter in front of the gym, and the mat inside it. */
export const block: Paint = (to, w) => {
  const { part, partT } = w.run;
  const { from, to: end } = RING;
  to.block(from - 12, FLOOR - 1, end - from + 24, 6, 0xe8d8f0, 0xffffff);
  to.box(from - 12, FLOOR + 5, end - from + 24, 14, 0x5a1478);
  for (let x = from - 6; x < end + 8; x += 40) to.box(x, FLOOR + 7, 20, 10, 0xffc145);
  const up = part === PART.hunt ? 0 : part === PART.dark ? Math.max(0, partT - 80) * 1.6 : 300;
  if (up < 240) {
    to.box(GYM, 0, 700, FLOOR - up, 0x1a1030);
    for (let y = FLOOR - up - 12; y > -12; y -= 13) {
      to.box(GYM + 6, y, 690, 11, 0x4a3a7a);
      to.box(GYM + 6, y, 690, 2, 0x7460b0);
    }
    to.box(GYM + 6, FLOOR - up - 5, 690, 5, 0xffc145);
  }
};
