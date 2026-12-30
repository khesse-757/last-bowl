import { toward } from '../body';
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

/** True if they simply make room for it. */
export function makeRoom(w: World, f: Foe, hit: Hit): boolean {
  const single = hit.from === 'shot' && w.heroes[hit.who]?.kind !== HERO.ink && w.heroes[hit.who]?.kind !== HERO.jarl;
  if (!single) return false;
  if (!f.tag) w.emit('whiff', f.x, f.y - 14, hit.who);
  f.tag = 24;
  return true;
}
