import { ACT, FOE, PHASE, type Foe } from '../state';
import type { World } from '../world';
import { FLOOR } from '../rooms';
import { theCoo } from './bigCoo';
import { MIDDLE, RING, theChamp } from './champ';
import { deckOf, right } from './convoy';
import { say } from './kit';
import { CHAMP_SEES, CHAMP_TALE, COO_SEES, COO_TALE, HOG_SEES, HOG_TALE, type Beats, type Sees } from './beats';

/** One picture in a bubble, and whose it is. `face` -1 hangs it on the other side. */
export interface Tale {
  clip: 'flyer' | 'coojob' | 'coowants' | 'cold' | 'hogjob' | 'hogwants' | 'nogold' | 'champjob' | 'champwants' | 'taste' | 'truth';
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
  if (scene === ROOFS && part === 3 && between(t, COO_TALE.promise - 24, COO_TALE.end + 24)) {
    const f = theCoo(w);
    if (f) return { x: f.x - 122, y: FLOOR - 46 - come(COO_TALE.promise - 24, COO_TALE.end) * 260, face: 1 };
  }
  if (scene === RING_AT && part === 2 && between(t, CHAMP_TALE.promise - 24, CHAMP_TALE.end + 24)) {
    const f = theChamp(w);
    if (f) return { x: f.x - 130, y: FLOOR - 50 - come(CHAMP_TALE.promise - 24, CHAMP_TALE.end) * 260, face: 1 };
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
  /** What they saw and what they did is their own thought. What they were promised comes from the Stink itself. */
  const hired = (b: Beats, job: Tale['clip'], wants: Tale['clip'], own: Omit<Tale, 'clip'>, its: Omit<Tale, 'clip'>): Tale | null =>
    between(t, b.flyer, b.job - 8)
      ? { clip: 'flyer', ...own }
      : between(t, b.job, b.promise - 8)
        ? { clip: job, ...own }
        : between(t, b.promise, b.end)
          ? { clip: wants, ...its }
          : null;
  switch (w.room.scene) {
    case ROOFS: {
      const f = theCoo(w);
      if (!f) return null;
      const over = { x: f.x - 76, y: FLOOR - 104 };
      if (part === 3) return hired(COO_TALE, 'coojob', 'coowants', { ...over, face: 1 }, { x: f.x - 146, y: FLOOR - 124, face: 1 });
      if (part === 5 && between(t, COO_SEES.from, COO_SEES.to)) return { clip: 'truth', x: f.x, y: FLOOR - 92, face: 1 };
      if (part === 5 && between(t, COO_SEES.fake, COO_SEES.tin - 8)) return { clip: 'cold', x: f.x, y: FLOOR - 92, face: 1 };
      return null;
    }
    case ROAD: {
      const f = w.foes.find((o) => o.kind === FOE.hog);
      if (!f) return null;
      const z = deckOf(w);
      const over = { x: f.x + 10, y: 104 };
      if (part === 2) return hired(HOG_TALE, 'hogjob', 'hogwants', { ...over, face: 1 }, { x: right(z) - 6, y: 96, face: -1 });
      if (part === 3 && between(t, HOG_SEES.from, HOG_SEES.to)) return { clip: 'truth', ...over, face: 1 };
      if (part === 3 && between(t, HOG_SEES.fake, HOG_SEES.spin - 4)) return { clip: 'nogold', ...over, face: 1 };
      return null;
    }
    case RING_AT: {
      const f = theChamp(w);
      if (!f) return null;
      if (part === 2)
        return hired(CHAMP_TALE, 'champjob', 'champwants', { x: f.x - 10, y: 104, face: -1 }, { x: f.x - 154, y: FLOOR - 128, face: 1 });
      if (part === 3 && between(t, CHAMP_SEES.from, CHAMP_SEES.to))
        return { clip: 'taste', x: f.x + (f.x > MIDDLE ? -14 : 14), y: 104, face: f.x > MIDDLE ? -1 : 1 };
      return null;
    }
    default:
      return null;
  }
}

/** The few words that go with it, and the sound of a thought. Called once per step. */
export function tell(w: World, b: Beats): void {
  const t = w.run.partT;
  if (t === b.flyer) w.emit('paper', 0, 0);
  if (t === b.job) w.emit('thought', 0, 0, -1, 0);
  if (t === b.promise) w.emit('thought', 0, 0, -1, 1);
}

/** While they look at the ember: who holds the tin, and whose eyes are on it. */
export function theTin(w: World): { hero: number; x: number; y: number; face: number; from: number } | null {
  const { scene } = w.room;
  const { part, partT: t, phase } = w.run;
  if (phase !== PHASE.fight) return null;
  const b = scene === ROOFS && part === 5 ? COO_SEES : scene === ROAD && part === 3 ? HOG_SEES : scene === RING_AT && part === 3 ? CHAMP_SEES : null; // prettier-ignore
  const f = w.foes.find((o) => o.kind === FOE.coo || o.kind === FOE.hog || o.kind === FOE.champ);
  if (!b || !f || !between(t, b.tin, b.gone)) return null;
  let hero = -1;
  w.heroes.forEach((h, i) => {
    if (h.on && (hero < 0 || Math.abs(h.x - f.x) < Math.abs(w.heroes[hero]!.x - f.x))) hero = i;
  });
  const h = w.heroes[hero];
  return h ? { hero, x: h.x, y: h.y, face: Math.sign(f.x - h.x) || 1, from: b.tin } : null;
}

/** They stand still and look at it, and so does he who holds it. */
export function ashamed(w: World, f: Foe, b: Sees, line: number): void {
  const t = w.run.partT;
  if (t === b.fake) w.emit('thought', f.x, f.y - 80, -1, 2);
  if (t === b.tin) w.emit('tin', f.x, f.y - 40);
  if (t === b.line) say(w, line, f.x, f.y - 90);
  const tin = theTin(w);
  if (!tin) return;
  f.face = -tin.face;
  const h = w.heroes[tin.hero]!;
  if (h.act === ACT.free) h.face = tin.face;
}
