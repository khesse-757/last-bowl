import { toward } from '../body';
import { hurtHero, type Hit } from '../combat';
import { HERO, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, rest, warned, warnIf, type Brain } from './kit';
import { touches } from './sock';

/** `tag`: the first bit says that somebody split his lid, the rest counts how often it went clang. */
export const lidless = (f: Foe): boolean => (f.tag & 1) === 1;
/** After this many clangs an arrow shows the way: over his head. */
const CLANGS = 2;
export const showsWay = (f: Foe): boolean =>
  !lidless(f) && f.tag >> 1 >= CLANGS && f.mode !== MODE.dazed && f.mode !== MODE.dying && f.mode !== MODE.warn;

/** Lid Rat: behind a lid, one slow step at a time, then a shove. A shove that finds nobody leaves him wide open. */
export const rat: Brain = (w, f, hero, slot, pace) => {
  const t = w.tune.rat;
  const dx = hero.x - f.x;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, 0, 0.3);
    if (!warned(f, t.warnMs, pace)) return;
    go(f, MODE.act);
    w.emit('shove', f.x, f.y - 14, -1, 0, f.face);
    return;
  }
  if (f.mode === MODE.act) {
    f.vx = f.face * pps(t.shove);
    if (touches(w, f, hero) && hurtHero(w, slot, t.damage, f.face, false, f.kind)) {
      hero.vx = f.face * 4.2;
      return rest(w, f, t.restMs);
    }
    if (f.t < steps(t.shoveMs)) return;
    f.vx *= 0.3;
    go(f, MODE.dazed);
    return;
  }
  if (f.mode === MODE.dazed) {
    f.vx = toward(f.vx, 0, 0.2);
    if (f.t > steps(t.openMs)) rest(w, f, t.restMs);
    return;
  }
  // he turns slowly, and that is the way in. `bounces` counts it
  if (dx * f.face < 0) {
    f.vx = toward(f.vx, 0, 0.2);
    if (++f.bounces > steps(t.turnMs)) Object.assign(f, { face: -f.face, bounces: 0 });
    return;
  }
  f.bounces = 0;
  f.vx = toward(f.vx, Math.abs(dx) > 30 ? f.face * pps(t.walk) * pace * (lidless(f) ? 1.6 : 1) : 0, 0.12);
  warnIf(w, f, f.grounded === 1 && Math.abs(dx) < 74 && Math.abs(hero.y - f.y) < 34, 38);
};

/** True if the lid takes it. From above, from behind, or while he is open, it does not. */
export function lidStops(w: World, f: Foe, hit: Hit): boolean {
  if (lidless(f) || f.mode === MODE.dazed || f.mode === MODE.thrown || f.mode === MODE.stunned) return false;
  if (hit.from === 'gas' || hit.from === 'burn' || hit.from === 'signature' || hit.from === 'blast') return false;
  if (hit.from === 'sky' || hit.from === 'punt') {
    f.tag = 1;
    w.emit('lidsplit', f.x + f.face * 10, f.y - 16, hit.who, 0, f.face);
    return false;
  }
  if (hit.above || hit.dir === f.face) {
    // somebody found it by himself
    f.tag = 0;
    return false;
  }
  f.tag = Math.min(200, f.tag + 2);
  w.emit('lidclang', f.x + f.face * 14, f.y - 18, hit.who, 0, f.face);
  const h = w.heroes[hit.who];
  if (h && hit.from === 'melee') h.vx = f.face * (h.kind === HERO.jarl ? 1 : 2.2);
  return true;
}
