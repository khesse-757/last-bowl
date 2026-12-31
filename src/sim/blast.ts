import { alive, hitFoe, hurtHero } from './combat';
import { ACT, FOE } from './state';
import type { World } from './world';

/** An explosion does not care whose side anybody is on. */
export function blast(w: World, x: number, y: number, reach: number, damage: number, who: number, cause: number): void {
  w.emit('kaboom', x, y, who, reach);
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.hypot(h.x - x, h.y - 20 - y) > reach) return;
    // whoever sent it back gets less of his own medicine
    hurtHero(w, i, i === who ? damage * 0.4 : damage, Math.sign(h.x - x) || 1, false, cause);
  });
  for (const f of [...w.foes]) {
    if (!alive(f) || (f.kind >= FOE.lever && f.kind !== FOE.crate && f.kind !== FOE.vent) || Math.hypot(f.x - x, f.y - 14 - y) > reach + 8)
      continue;
    const { blastDamage, push, lift, stunMs } = w.tune.missiles;
    hitFoe(w, f, {
      damage: blastDamage,
      dir: Math.sign(f.x - x) || 1,
      push: push * 1.3,
      lift,
      stunMs,
      freezeMs: 70,
      shake: 5,
      who,
      from: 'blast',
    });
  }
}
