import { hitFoe, hurtHero } from '../combat';
import { FIRST, first } from '../scenes/kit';
import { ACT, FOE, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { toward } from '../body';
import { go, rest, warned, warnIf, type Brain } from './kit';

/** Wet Dog: shakes and soaks the lane. Crouch beside him for a moment and he is on your side for good. `tag` is his person, plus one. */
export const dog: Brain = (w, f, hero, _slot, pace) => {
  if (f.tag) return friend(w, f);
  const t = w.tune.dog;
  const dx = hero.x - f.x;
  const kind = w.heroes.findIndex((h) => h.on && h.crouch > 0 && h.grounded && Math.abs(h.x - f.x) < 44 && Math.abs(h.y - f.y) < 12);
  if (kind >= 0) {
    // somebody is being nice. He stops everything and thinks about it. `bounces` counts how long
    f.vx = 0;
    f.face = Math.sign(w.heroes[kind]!.x - f.x) || f.face;
    if (f.mode !== MODE.calm) go(f, MODE.calm);
    if (++f.bounces < steps(t.trustMs)) return;
    Object.assign(f, { tag: kind + 1, bounces: 0, rest: 30 });
    w.emit('friend', f.x, f.y - 20, kind, FOE.dog);
    return first(w, FIRST.dog, kind);
  }
  f.bounces = Math.max(0, f.bounces - 1);
  if (f.mode === MODE.warn) {
    f.vx = 0;
    if (warned(f, t.warnMs, pace)) go(f, MODE.act);
    return;
  }
  if (f.mode === MODE.act) {
    if (f.t === 6)
      w.heroes.forEach((h, i) => {
        if (!h.on || h.act === ACT.down || Math.hypot(h.x - f.x, h.y - f.y) > t.reach) return;
        if (hurtHero(w, i, t.damage, Math.sign(h.x - f.x) || 1, false, f.kind)) h.vx = Math.sign(h.x - f.x) * 3.4;
      });
    if (f.t === 6) w.emit('soak', f.x, f.y - 14);
    if (f.t > 30) rest(w, f, t.restMs);
    return;
  }
  f.face = Math.sign(dx) || f.face;
  f.vx = toward(f.vx, Math.abs(dx) > 40 && Math.abs(dx) < 240 ? f.face * pps(t.walk) * pace : 0, 0.1);
  warnIf(w, f, f.grounded === 1 && Math.abs(dx) < t.reach * 0.9 && Math.abs(hero.y - f.y) < 40, 34);
};

/** Trots along, and bites whoever is not one of us. */
function friend(w: World, f: Foe): void {
  const t = w.tune.dog;
  const me = w.heroes[f.tag - 1];
  const h = me?.on ? me : w.heroes[w.nearestHero(f.x, f.y)];
  if (!h) return void (f.vx = toward(f.vx, 0, 0.2));
  const prey = w.foes.find(
    (o) =>
      o !== f && o.kind < FOE.lever && o.mode !== MODE.dying && o.kind !== FOE.dog && Math.abs(o.x - f.x) < 130 && Math.abs(o.y - f.y) < 30,
  );
  if (f.rest > 0) f.rest--;
  const to = prey && f.rest <= 0 ? prey.x : h.x - h.face * 34;
  const gap = to - f.x;
  f.face = Math.abs(gap) > 8 ? Math.sign(gap) : h.face;
  f.vx = toward(f.vx, Math.abs(gap) > 10 ? Math.sign(gap) * Math.min(4.2, 1 + Math.abs(gap) * 0.05) : 0, 0.4);
  // too far up or down to follow: he takes a run, and is simply there
  if (f.grounded && h.grounded && Math.abs(h.y - f.y) > 34 && f.t % 40 === 0) {
    if (h.y < f.y) Object.assign(f, { vy: -Math.min(10, Math.sqrt(0.62 * (f.y - h.y + 14))), grounded: 0 });
    else Object.assign(f, { y: f.y + 5, vy: 0.5, grounded: 0 });
  }
  if (Math.abs(h.x - f.x) > 420) Object.assign(f, { x: h.x - h.face * 40, y: h.y - 4, vy: 0 });
  if (!prey || f.rest > 0 || Math.abs(prey.x - f.x) > 22) return;
  f.rest = steps(t.biteMs);
  Object.assign(f, { mode: MODE.act, t: 0 });
  hitFoe(w, prey, { damage: t.bite, dir: f.face, push: 150, lift: 60, stunMs: 300, freezeMs: 40, who: f.tag - 1, from: 'support' });
}
