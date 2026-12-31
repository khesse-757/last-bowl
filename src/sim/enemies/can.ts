import { FOE_SIZE, toward } from '../body';
import { blast } from '../blast';
import { alive, type Hit } from '../combat';
import { CAUSE, FOE, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, warned, warnIf, type Brain } from './kit';

/** Bean Can: trots along, starts to hiss, and then it is everybody's problem. `tag` is 1 while the fuse burns. */
export const can: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.can;
  const dx = hero.x - f.x;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, 0, 0.3);
    f.face = Math.sign(dx) || f.face;
    if (warned(f, t.warnMs, pace)) go(f, MODE.act);
    return;
  }
  if (f.mode === MODE.act) {
    // it steers badly. Jump over it and it needs a moment to turn round
    f.vx = toward(f.vx, Math.sign(dx) * pps(t.run) * pace, 0.13);
    f.face = Math.sign(f.vx) || f.face;
    if (Math.hypot(dx, hero.y - f.y) < t.reach * 0.6 || f.t > steps(t.fuseMs)) bang(w, f, -1);
    return;
  }
  if (f.tag) return go(f, MODE.act);
  f.face = Math.sign(dx) || f.face;
  f.vx = toward(f.vx, Math.abs(dx) > 90 ? f.face * pps(t.run) * 0.42 * pace : 0, 0.12);
  if (warnIf(w, f, f.grounded === 1 && Math.abs(dx) < 190 && Math.abs(hero.y - f.y) < 60, 30)) {
    f.tag = 1;
    w.emit('hiss', f.x, f.y - 20);
  }
};

function bang(w: World, f: Foe, who: number): void {
  if (!alive(f)) return;
  const { blast: reach, damage } = w.tune.can;
  w.foes = w.foes.filter((o) => o !== f);
  w.run.kills++;
  blast(w, f.x, f.y - 12, reach, damage, who, CAUSE.blast);
}

/** A can never breaks. It flies, with the fuse burning, and it remembers who sent it. Always true: nothing else happens to it. */
export function kickCan(w: World, f: Foe, hit: Hit): boolean {
  if (hit.from === 'blast' || hit.from === 'signature') {
    bang(w, f, hit.who);
    return true;
  }
  if (hit.from === 'burn' || (hit.from === 'gas' && f.tag)) return true;
  const { push, lift } = w.tune.missiles;
  Object.assign(f, {
    tag: 1,
    burnBy: hit.who + 1,
    vx: hit.dir * pps(push * (hit.from === 'melee' || hit.from === 'sky' || hit.from === 'punt' ? 1.35 : 0.8)),
    vy: -pps(lift) * 0.8,
    grounded: 0,
    stun: 60,
    bounces: 0,
  });
  go(f, MODE.thrown);
  f.flash = 3;
  w.emit('hiss', f.x, f.y - 20);
  w.emit('hit', f.x, f.y - 12, hit.who, 1, hit.dir);
  return true;
}

/** On its way back: the first one it touches, or the ground, sets it off. */
export function flyingCan(w: World, f: Foe): boolean {
  if (f.mode !== MODE.thrown || f.t < 3) return false;
  const met = w.foes.some(
    (o) =>
      o !== f && alive(o) && o.kind < FOE.lever && Math.abs(o.x - f.x) < (FOE_SIZE[o.kind]?.half ?? 10) + 12 && Math.abs(o.y - f.y) < 40,
  );
  if (!met && !f.grounded) return false;
  bang(w, f, f.burnBy - 1);
  return true;
}
