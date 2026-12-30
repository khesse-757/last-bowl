import { FOE_SIZE, toward } from '../body';
import { hitFoe } from '../combat';
import { launch } from '../missiles';
import { ACT, MISSILE, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, rest, warned, warnIf, type Brain } from './kit';

/** Little Duster: hovers off to one side, tilts, and crosses over your head with a line of pine fresheners. */
export const duster: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.duster;
  const level = Math.max((w.room.top ?? 0) + 40, hero.y - t.high);
  const dx = hero.x - f.x;
  if (stomped(w, f)) return;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, -f.face * 0.5, 0.1);
    f.vy = toward(f.vy, 0, 0.1);
    if (!warned(f, t.warnMs, pace)) return;
    f.vx = f.face * pps(t.speed) * 2.1;
    return go(f, MODE.act);
  }
  if (f.mode === MODE.act) {
    f.vy = Math.sin(f.t * 0.12) * 0.25;
    const every = steps(t.dropMs);
    if (f.t % every === 4 && f.t < every * t.drops) {
      launch(w, { kind: MISSILE.pine, from: f.id, x: f.x, y: f.y, vx: f.vx * 0.25, vy: 0.6 });
      w.emit('pinedrop', f.x, f.y);
    }
    if (f.t > every * (t.drops + 1)) rest(w, f, t.restMs);
    return;
  }
  // off to the side it is already on
  const others = w.foes.filter((o) => o !== f && o.kind === f.kind && Math.abs(o.x - f.x) < 40 && Math.abs(o.y - f.y) < 30);
  const side = f.id % 2 ? 1 : -1;
  // two of them never share a piece of sky
  const apart = others.length ? (others.some((o) => o.id < f.id) ? 60 : 0) : 0;
  f.vx = toward(f.vx, Math.sign(hero.x + side * (105 + apart) - f.x) * pps(t.speed) * pace, 0.08);
  f.vy = toward(f.vy, Math.max(-1.6, Math.min(1.6, (level + Math.sin(f.t * 0.07) * 6 - f.y) / 18)), 0.12);
  f.face = Math.sign(dx) || f.face;
  warnIf(w, f, Math.abs(f.y - level) < 24 && Math.abs(dx) > 50 && Math.abs(dx) < 175, 26);
};

/** Land on it and it was never a helicopter. */
function stomped(w: World, f: Foe): boolean {
  const { half, high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
  const i = w.heroes.findIndex(
    (h) => h.on && h.act !== ACT.down && !h.grounded && h.vy > 0.8 && Math.abs(h.x - f.x) < half + 9 && Math.abs(h.y - (f.y - high)) < 10,
  );
  const h = w.heroes[i];
  if (!h) return false;
  Object.assign(h, { vy: -7, airUsed: 0, canCut: 0, safe: Math.max(h.safe, 12) });
  w.emit('stomp', f.x, f.y - high, i);
  hitFoe(w, f, { damage: 60, dir: h.face, push: 60, lift: 0, stunMs: 400, freezeMs: 60, shake: 2, who: i, from: 'support' });
  return true;
}
