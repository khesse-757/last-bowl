import { toward } from '../body';
import { launch } from '../missiles';
import { MISSILE, MODE } from '../state';
import { pps, steps } from '../tuning';
import { go, keepAway, rest, warned, warnIf, type Brain } from './kit';

/** How high he shoots: over a duck, under a jump. */
export const MUZZLE = 36;

/** Stink Bug: kneels, takes aim where everybody can see it, fires three, and pulls his shell over his head. `tag` counts the hiding. */
export const bug: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.bug;
  const dx = hero.x - f.x;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, 0, 0.3);
    // he follows you with the line until just before the first shot
    if (f.t < steps(t.warnMs) * 0.6) f.face = Math.sign(dx) || f.face;
    if (warned(f, t.warnMs, pace)) go(f, MODE.act);
    return;
  }
  if (f.mode === MODE.act) {
    const gap = steps(t.gapMs);
    if (f.t % gap === 1) {
      launch(w, { kind: MISSILE.pellet, from: f.id, x: f.x + f.face * 16, y: f.y - MUZZLE, vx: f.face * pps(t.speed), vy: 0 });
      w.emit('pellet', f.x + f.face * 16, f.y - MUZZLE, -1, 0, f.face);
      f.vx = -f.face * 0.5;
    }
    if (f.t < gap * t.shots) return;
    rest(w, f, t.restMs);
    f.tag = steps(t.hideMs);
    return;
  }
  if (f.tag > 0) {
    f.tag--;
    f.vx = toward(f.vx, 0, 0.3);
    return;
  }
  keepAway(f, dx, 80, t.near, t.walk * pace);
  warnIf(w, f, f.grounded === 1 && Math.abs(dx) < t.near * 1.35 && Math.abs(hero.y - f.y) < 44, 34);
};
