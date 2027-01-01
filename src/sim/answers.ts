import type { Hit } from './combat';
import { bell } from './scenes/bigCoo';
import { woksOf } from './scenes/blue/beam';
import { open } from './scenes/blue/inside';
import { KIND } from './scenes/blue/plan';
import { stuck } from './scenes/blue/weapons';
import { STEP } from './scenes/finale';
import { things, zonesOf } from './scenes/kit';
import { FOE, MODE, ZONE, type Foe } from './state';
import type { World } from './world';

/** What would help, for the small picture over whatever was hit. */
export const NEED = { nothing: 0, beam: 1, gas: 2, lock: 3, stars: 4, fists: 5, string: 6, bell: 7, back: 8 } as const;
/** Below this share a hit is only a chip. */
const BARELY = 0.25;

const ASKED: readonly number[] = [
  FOE.gun, FOE.eye, FOE.clamp, FOE.cheese, FOE.halfCheese, FOE.washer, FOE.crop, FOE.hog, FOE.champ, FOE.coo, FOE.moon,
]; // prettier-ignore
/** Everything big that says out loud what a hit did. */
export const answers = (f: { kind: number }): boolean => ASKED.includes(f.kind);

/** What works better on this one, right now. */
export function needOf(w: World, f: Foe, from: Hit['from']): number {
  const { part, room } = w.run;
  if (f.kind === FOE.gun) return NEED.beam;
  if (f.kind === FOE.clamp) {
    if (!open(w).includes(f.tag)) return NEED.lock;
    if (f.tag === KIND.beam) return NEED.beam;
    return f.tag === KIND.mold && zonesOf(w, ZONE.mold).some((z) => z.hp === 9) ? NEED.gas : NEED.stars;
  }
  if (f.kind === FOE.cheese && w.room.scene === 8 && part === STEP.pot) return NEED.string;
  if (f.kind === FOE.coo) return room && things(w, FOE.lever).length ? NEED.bell : NEED.stars;
  if (f.kind === FOE.crop || f.kind === FOE.hog) return NEED.back;
  return from === 'shot' || from === 'gas' ? NEED.fists : NEED.stars;
}

/** Where that is, for an arrow. Null when it is right here. */
export function placeOf(w: World, f: Foe, need: number): { x: number; y: number } | null {
  if (need === NEED.lock) {
    const o = things(w, FOE.clamp).filter((c) => open(w).includes(c.tag)).sort((a, b) => a.tag - b.tag)[0]; // prettier-ignore
    return o ? { x: o.x, y: o.y - 18 } : null;
  }
  const near = (list: readonly Foe[]) => [...list].sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  const to =
    need === NEED.beam ? near(woksOf(w)) : need === NEED.bell ? bell(w) : need === NEED.string ? near(things(w, FOE.string)) : null;
  return to ? { x: to.x, y: to.y - 20 } : null;
}

/** One of three: it works, it barely works, or it does nothing. `share` is how much of the hit came through. */
export function answer(w: World, f: Foe, hit: Hit, share: number): void {
  const at = [f.x, f.y - 24] as const;
  const soft = hit.from === 'gas' || hit.from === 'burn';
  // a cloud hangs around and a flame burns on. They only speak up when they help
  if (share <= 0) {
    // somebody who is only making his entrance needs nothing
    const need = f.kind === FOE.clamp ? needOf(w, f, hit.from) : NEED.nothing;
    return soft ? undefined : w.emit('nope', ...at, hit.who, need, hit.dir);
  }
  const own = hit.from === 'beam' || hit.from === 'back' || hit.from === 'signature' || f.mode === MODE.dazed;
  const sits = f.kind === FOE.gun && stuck(w);
  if (soft) return;
  if (own || sits || share >= BARELY) return w.emit('works', ...at, hit.who, f.id, hit.dir);
  w.emit('barely', ...at, hit.who, needOf(w, f, hit.from), hit.dir);
}
