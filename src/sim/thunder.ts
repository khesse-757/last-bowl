import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { HERO, type Foe, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Six seconds as a thunder god. A third taller, and nothing stops him. */
export function becomeGod(w: World, i: number, h: Hero): void {
  h.godT = steps(w.tune.god.lastMs);
  w.emit('god', h.x, h.y - 30, i);
}

export function stepGod(w: World, i: number, h: Hero): void {
  if (h.kind !== HERO.jarl || !h.godT) return;
  if (--h.godT === 0) w.emit('shrink', h.x, h.y - 24, i);
}

/** The bolt jumps from whoever he hit to the next one. */
export function crackle(w: World, i: number, h: Hero, from: Foe): void {
  if (!h.godT) return;
  const t = w.tune.god;
  let next: Foe | undefined;
  let near: number = t.jump;
  for (const f of w.foes) {
    const d = Math.hypot(f.x - from.x, f.y - from.y);
    if (f !== from && alive(f) && f.hp > 0 && d < near) [next, near] = [f, d];
  }
  if (!next) return;
  const high = (f: Foe) => f.y - (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high / 2;
  w.emit('zap', next.x, high(next), i, from.x - next.x, high(from) - high(next));
  hitFoe(w, next, {
    damage: t.zap,
    dir: Math.sign(next.x - from.x) || 1,
    push: 60,
    lift: 60,
    stunMs: 420,
    freezeMs: 40,
    who: i,
    from: 'support',
  });
}
