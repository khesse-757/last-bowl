import { FOE, PHASE } from '../state';
import type { World } from '../world';
import { FLOOR } from '../rooms';
import { theCoo } from './bigCoo';
import { MIDDLE, RING, theChamp } from './champ';
import { deckOf, right } from './convoy';
import { say } from './kit';
import { CHAMP_SEES, CHAMP_TALE, COO_SEES, COO_TALE, HOG_SEES, HOG_TALE, type Beats } from './beats';

/** One picture in a bubble, and whose it is. `face` -1 hangs it on the other side. */
export interface Tale {
  clip: 'cold' | 'mine' | 'hungry' | 'lie' | 'truth';
  x: number;
  y: number;
  face: number;
}
/** The scene whose boss is meant, and the parts. */
const [ROOFS, ROAD, RING_AT] = [4, 5, 6] as const;

const between = (t: number, from: number, to: number): boolean => t >= from && t < to;

/** Where the Stink whispers. Null when it has nothing to say. */
export function whispers(w: World): { x: number; y: number; face: number } | null {
  const { part, partT: t } = w.run;
  const { scene } = w.room;
  const come = (from: number, end: number): number => Math.max(0, 1 - (t - from) / 24) ** 2 + Math.max(0, (t - end + 16) / 24) ** 2;
  if (scene === ROOFS && part === 3 && between(t, COO_TALE.lie - 24, COO_TALE.end + 24)) {
    const f = theCoo(w);
    if (f) return { x: f.x - 122, y: FLOOR - 46 - come(COO_TALE.lie - 24, COO_TALE.end) * 260, face: 1 };
  }
  if (scene === RING_AT && part === 2 && between(t, CHAMP_TALE.lie - 24, CHAMP_TALE.end + 24)) {
    const f = theChamp(w);
    if (f) return { x: f.x - 130, y: FLOOR - 50 - come(CHAMP_TALE.lie - 24, CHAMP_TALE.end) * 260, face: 1 };
  }
  return null;
}

/** It flies past with dinner in its belly, and this time somebody looks. */
export function flaunts(w: World): { x: number; y: number; face: number } | null {
  const { part, partT: t } = w.run;
  const { scene } = w.room;
  const fly = (from: number, a: number, b: number, y: number) => ({ x: a + (b - a) * ((t - from) / 150), y, face: Math.sign(b - a) });
  if (scene === ROOFS && part === 5 && between(t, 90, 240)) return fly(90, 1780, 2420, 96);
  if (scene === RING_AT && part === 3 && between(t, 110, 260)) return fly(110, RING.from - 60, RING.to + 90, 92);
  return null;
}

/** The picture that is up right now. */
export function taleOf(w: World): Tale | null {
  const { part, partT: t, phase } = w.run;
  if (phase !== PHASE.fight) return null;
  const pick = (b: Beats, x: number, y: number): Tale | null => (between(t, b.lie, b.end) ? { clip: 'lie', x, y, face: 1 } : null);
  switch (w.room.scene) {
    case ROOFS: {
      const f = theCoo(w);
      if (!f) return null;
      const over = { x: f.x - 76, y: FLOOR - 104 };
      if (part === 3 && between(t, COO_TALE.mind, COO_TALE.lie - 10)) return { clip: 'cold', ...over, face: 1 };
      if (part === 3) return pick(COO_TALE, f.x - 146, FLOOR - 124);
      if (part === 5 && between(t, COO_SEES.from, COO_SEES.to)) return { clip: 'truth', x: f.x, y: FLOOR - 92, face: 1 };
      return null;
    }
    case ROAD: {
      const f = w.foes.find((o) => o.kind === FOE.hog);
      if (!f) return null;
      const z = deckOf(w);
      const over = { x: f.x + 10, y: 104 };
      if (part === 2 && between(t, HOG_TALE.mind, HOG_TALE.lie - 10)) return { clip: 'mine', ...over, face: 1 };
      if (part === 2 && between(t, HOG_TALE.lie, HOG_TALE.end)) return { clip: 'lie', x: right(z) - 6, y: 96, face: -1 };
      if (part === 3 && between(t, HOG_SEES.from, HOG_SEES.to)) return { clip: 'truth', ...over, face: 1 };
      return null;
    }
    case RING_AT: {
      const f = theChamp(w);
      if (!f) return null;
      if (part === 2 && between(t, CHAMP_TALE.mind, CHAMP_TALE.lie - 10)) return { clip: 'hungry', x: f.x - 10, y: 104, face: -1 };
      if (part === 2) return pick(CHAMP_TALE, f.x - 154, FLOOR - 128);
      if (part === 3 && between(t, CHAMP_SEES.from, CHAMP_SEES.to))
        return { clip: 'truth', x: f.x + (f.x > MIDDLE ? -14 : 14), y: 104, face: f.x > MIDDLE ? -1 : 1 };
      return null;
    }
    default:
      return null;
  }
}

/** The few words that go with it, and the sound of a thought. Called once per step. */
export function tell(w: World, b: Beats): void {
  const t = w.run.partT;
  if (t === b.mind) w.emit('thought', 0, 0, -1, 0);
  if (t !== b.lie) return;
  w.emit('thought', 0, 0, -1, 1);
  say(w, 64);
}
