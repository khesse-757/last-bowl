import { launch } from '../missiles';
import { MISSILE, MODE } from '../state';
import { pps, steps } from '../tuning';
import { go, rest, warned, warnIf, type Brain } from './kit';

/** Porta Potty: shut, everything bounces off. The door opens, and only then does it fire. Rolls run along the floor: jump. */
export const porta: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.porta;
  const dx = hero.x - f.x;
  f.vx = 0;
  if (f.mode === MODE.warn) {
    if (!warned(f, t.warnMs, pace)) return;
    f.face = Math.sign(dx) || f.face;
    return go(f, MODE.act);
  }
  if (f.mode === MODE.act) {
    const gap = steps(t.gapMs);
    if (f.t % gap === 4 && f.t < gap * t.shots) {
      launch(w, { kind: MISSILE.roll, from: f.id, x: f.x + f.face * 18, y: f.y - 8, vx: f.face * pps(t.speed), vy: 0 });
      w.emit('lob', f.x, f.y - 14, -1, 0, f.face);
    }
    // it stays open a moment longer than it should
    if (f.t > gap * t.shots + 40) rest(w, f, t.restMs);
    return;
  }
  f.face = Math.sign(dx) || f.face;
  if (warnIf(w, f, Math.abs(dx) < 250 && Math.abs(hero.y - f.y) < 90, 60)) w.emit('gate', f.x, f.y - 30);
};
