import { keyFor, type Guide } from '../input/layouts';
import { STEP } from '../sim/scenes/finale';
import { ZONE, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { waveOf } from '../sim/waves';
import { FIRSTS, LINES } from './lines';
import { RANK, type Says } from './queue';

export const says = (text: string, small = '', seconds = 1.5, rank: number = RANK.title, color = '#ffd34d', solid = false, scale = 2): Says => ({
  text, small, t: Math.round(seconds * 60), color, solid, scale, rank,
}); // prettier-ignore

/** What the game says about something that just happened, or nothing. */
export function saysFor(e: SimEvent, w: World, guide: Guide, touch: boolean): Says | null {
  switch (e.type) {
    case 'link':
      return says(e.n > 2 ? `LINK OF ${e.n}!` : 'LINK!', '', 0.9, RANK.moment, '#fff3b8', true);
    case 'bigone':
      return says('THE BIG ONE', '', 1.8, RANK.moment, '#ffd34d', true);
    case 'wave':
      return says(waveOf(e.n).title, waveOf(e.n).small, 1.8);
    case 'pick':
      return says('JUMP INTO A BOWL', '', 2.4);
    case 'cleared':
      return says('CLEARED!', 'It gets worse from here', 2.4, RANK.title, '#8affb0');
    case 'scene':
      // the board has enough to say
      return w.room.school ? null : says(w.room.title.toUpperCase(), w.room.words ?? '', 1.9, RANK.title, '#ffd34d', true, 4);
    case 'line':
      // in a Sock Storm the counter does the talking
      if ((w.room.safe || w.room.out) && e.n < 36) return null;
      // what friends say to each other at the end is bigger than what somebody mumbles in a fight
      return e.n >= 36 || e.n < 3
        ? says(LINES[e.n] ?? '', '', 2, RANK.title, '#fff6d8', true)
        : says('', LINES[e.n] ?? '', 2.4, RANK.chat, '#fff6d8', true);
    case 'thief':
      return says('THE STINK', 'Smelliest thing alive.', 1.7, RANK.moment, '#d9e85c', true, 4);
    case 'first':
      return w.room.freeLives ? null : says('', FIRSTS[e.n] ?? '', 2.6, RANK.hint, '#fff6d8', true);
    case 'gold':
      return says('NOW!', touch ? 'Special!' : `Special: ${keyFor(guide, 'special')}`, 1.9, RANK.now, '#ffd34d', true, 4);
    case 'missed': {
      const early = w.zones.some((z) => z.kind === ZONE.now && z.t < 100);
      return says('', early ? 'Too early! Wait for the gold ring.' : 'Wait for the gold ring.', 2, RANK.now, '#ff9aa4', true);
    }
    case 'checkpoint':
      // the bowl drops toward your hands. Not now
      if (w.room.scene === 8 && w.run.part >= STEP.stand) return null;
      return says('', 'Checkpoint. Nobody can take that away.', 1.8, RANK.hint, '#8affb0', true);
  }
  return null;
}
