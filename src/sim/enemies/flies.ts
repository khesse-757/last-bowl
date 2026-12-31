import { groundBelow, toward } from '../body';
import { hurtHero, type Hit } from '../combat';
import { HERO, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, rest, warned, warnIf, type Brain } from './kit';
import { touches } from './sock';

/** Fruit Fly Cloud: drifts in, gathers itself, and darts. A single shot goes right through the middle. `tag` counts down the hole it leaves. */
export const flies: Brain = (w, f, hero, slot, pace) => {
  const t = w.tune.flies;
  const dx = hero.x - f.x;
  const dy = hero.y - 12 - f.y;
  if (f.tag > 0) f.tag--;
  if (f.mode === MODE.dazed) return onTheFloor(w, f);
  // you hear them before you see them
  if (f.t % 34 === 0) w.emit('buzz', f.x, f.y - 14, -1, f.mode === MODE.act || f.mode === MODE.warn ? 1 : 0);
  // only the dart bites, and a dart always gathers itself first
  if (f.mode === MODE.act && touches(w, f, hero) && hurtHero(w, slot, t.damage, Math.sign(dx) || 1, true, f.kind))
    hero.safe = Math.max(hero.safe, 26);
  f.face = Math.sign(dx) || f.face;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, -f.face * 0.4, 0.1);
    f.vy = toward(f.vy, -0.3, 0.1);
    if (!warned(f, t.warnMs, pace)) return;
    const d = Math.hypot(dx, dy) || 1;
    const v = pps(t.dart) * pace;
    Object.assign(f, { vx: (dx / d) * v, vy: (dy / d) * v });
    return go(f, MODE.act);
  }
  if (f.mode === MODE.act) {
    if (f.t > steps(t.dartMs)) rest(w, f, t.restMs);
    return;
  }
  const d = Math.hypot(dx, dy) || 1;
  const v = pps(t.speed) * pace;
  f.vx = toward(f.vx, (dx / d) * v + Math.sin(f.t * 0.09 + f.id) * 0.5, 0.06);
  f.vy = toward(f.vy, (dy / d) * v + Math.cos(f.t * 0.13 + f.id) * 0.7, 0.08);
  warnIf(w, f, d < 130, 30);
};

/** Gas takes their breath away. Down they go, and there they lie for a moment. */
export function cough(w: World, f: Foe): void {
  if (f.mode === MODE.dazed || f.mode === MODE.dying) return;
  go(f, MODE.dazed);
  Object.assign(f, { vx: 0, vy: -1, tag: 0, stun: 0 });
  w.emit('cough', f.x, f.y - 14, -1, f.kind);
}

function onTheFloor(w: World, f: Foe): void {
  const ground = groundBelow(w, f.x, f.y);
  f.vx = toward(f.vx, 0, 0.1);
  f.vy = Math.min(5, f.vy + 0.3);
  if (f.y + f.vy >= ground) Object.assign(f, { y: ground, vy: 0 });
  if (f.t < steps(w.tune.flies.openMs)) return;
  rest(w, f, 300);
  f.vy = -2.2;
}

/** True if they simply make room for it. */
export function makeRoom(w: World, f: Foe, hit: Hit): boolean {
  if (f.mode === MODE.dazed) return false;
  const single = hit.from === 'shot' && w.heroes[hit.who]?.kind !== HERO.ink && w.heroes[hit.who]?.kind !== HERO.jarl;
  if (!single) return false;
  if (!f.tag) w.emit('whiff', f.x, f.y - 14, hit.who);
  f.tag = 24;
  return true;
}
