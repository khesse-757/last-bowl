import { hitFoe } from '../../combat';
import { FOE, HERO, MODE, ZONE, type Foe } from '../../state';
import type { World } from '../../world';
import { STEP } from '../finale';
import { thing, things, zonesOf } from '../kit';
import { fire } from './beam';
import { open } from './inside';
import { BACK, BEAM, EYE, KIND, LOOK, TOLL } from './plan';

/** Its face on the wall inside, as tall as the room. */
export const EYES = [
  { x: 306, y: 74 },
  { x: 454, y: 74 },
] as const;
/** An eye is a foe whose feet are its lower lid. This far below the middle of it. */
export const LOWER = 28;
/** Beams with this tag or the next one come out of an eye. */
export const FROM = 30;

export const eyesOf = (w: World): Foe[] => things(w, FOE.eye);
/** Heavy lids: any hit counts, and a few good ones pop it open. */
export const isShut = (f: Foe): boolean => f.mode === MODE.calm;
/** It is aiming. One hit now and the beam goes wild. */
export const isRed = (f: Foe): boolean => f.mode === MODE.warn;
/** Dizzy. Everything you have. */
export const isGold = (f: Foe): boolean => f.mode === MODE.dazed;

export function putEyes(w: World, spots: readonly { x: number; y: number }[]): void {
  spots.forEach(({ x, y }, n) => Object.assign(thing(w, FOE.eye, x, y + LOWER, 1000, n), { grounded: 0 }));
}

const outside = (w: World): boolean => w.run.part === STEP.siege;
/** What an eye is connected to: the gun that has the least left, or the string that is open. */
export function nerve(w: World, not = -1): Foe | undefined {
  if (outside(w)) {
    const guns = things(w, FOE.gun).sort((a, b) => a.hp - b.hp);
    return guns.find((f) => f.tag !== not) ?? guns[0];
  }
  // only what is open. Under mold it still feels a beam, so an eye is always worth a hit
  const clamps = things(w, FOE.clamp).filter((f) => open(w).includes(f.tag)).sort((a, b) => a.tag - b.tag); // prettier-ignore
  return clamps.find((f) => f.tag !== KIND.mold) ?? clamps[0];
}

/** Pain that goes somewhere. `share` is a piece of a whole gun. */
export function wound(w: World, share: number, who: number, not = -1): Foe | undefined {
  const f = nerve(w, not);
  if (!f) return undefined;
  hitFoe(w, f, { damage: f.max * share, dir: 1, push: 0, lift: 0, stunMs: 0, who, from: 'beam' });
  return f;
}

export function dizzy(w: World, f: Foe): void {
  if (!isGold(f)) w.emit('dizzy', f.x, f.y - LOWER, -1, f.tag);
  Object.assign(f, { mode: MODE.dazed, t: 0, bounces: 0 });
}

/** What a hit on it is worth, before it knows whether it is open. Whatever comes from far away or from high up is great at it. */
export function eyeSoak(w: World, f: Foe, from: string, who: number): number {
  if (from === 'gas' || from === 'burn') return 0;
  const h = w.heroes[who];
  if (from === 'back') return isShut(f) ? 1 : LOOK.curd;
  // his meter is worth a lot, but it is not the whole fight
  if (from === 'signature') return 0.5;
  if (from === 'sky' || from === 'punt') return LOOK.heavy;
  // COACH has to fly up here with the lightest hands of all
  return h?.kind === HERO.coach ? 1.3 : 1;
}

/** One eye, one step. Whatever hit it since the last one is missing from its health. */
export function stepEye(w: World, f: Foe): void {
  const lost = f.max - f.hp;
  f.hp = f.max;
  // over the street it aims every gun itself, inside each eye has its own beam
  const aims = zonesOf(w, ZONE.beam).find((z) => z.t < BEAM.fires && !z.hp && (z.owner < 10 || (z.owner - FROM) % 10 === f.tag));
  const who = w.nearestHero(f.x, f.y);
  const y = f.y - LOWER;
  if (isGold(f)) {
    if (lost) {
      w.emit('pupil', f.x, y, who, Math.round(lost));
      wound(w, (lost * LOOK.pupil) / (TOLL.hp * thickness(w)), who);
    }
    if (f.t > LOOK.gold) Object.assign(f, { mode: MODE.calm, t: 0, bounces: 0 });
    return;
  }
  if (aims) {
    if (!isRed(f)) Object.assign(f, { mode: MODE.warn, t: 0 });
    if (!lost) return;
    // the beam goes anywhere but where it should
    Object.assign(aims, { hp: BACK.wild, t: BEAM.fires, life: BEAM.fires + 44 });
    w.emit('turned', f.x, y, who, BACK.wild);
    return dizzy(w, f);
  }
  if (isRed(f)) Object.assign(f, { mode: MODE.calm, t: 0 });
  if (!lost) return;
  // in the last stand they are wide open, and every hit is right in the eye
  if (w.run.part === STEP.stand) return w.emit('pupil', f.x, y, who, Math.round(lost));
  w.emit('lidhit', f.x, y, who, Math.round(lost));
  wound(w, (lost * LOOK.lid) / (TOLL.hp * thickness(w)), who);
  f.bounces = Math.min(255, f.bounces + Math.ceil(lost));
  if (f.bounces < LOOK.lids || zonesOf(w, ZONE.sky).length) return;
  // now it is awake, and it wants to know who that was
  f.bounces = 0;
  w.emit('eyepop', f.x, y, who, f.tag);
  fire(w, { x: f.x, y }, FROM + f.tag);
  Object.assign(f, { mode: MODE.warn, t: 0 });
}

/** More friends, thicker guns. The same share of it has to hurt as much as the hit did. */
const thickness = (w: World): number => (nerve(w)?.max ?? TOLL.hp) / TOLL.hp;

/** Over the street it hangs from the moon, so it comes down with it. */
export function hangEye(w: World, low: number): void {
  for (const f of eyesOf(w)) f.y = EYE.y + LOWER + low;
}
