import { newHero } from '../sim/hero';
import { ACT } from '../sim/state';
import type { World } from '../sim/world';

/** A friend comes in the middle of a game, where no robot kept his seat: right beside somebody who is standing. */
export function sitDown(w: World, seat: number, hero: number): void {
  const beside = w.heroes.find((h) => h.on && h.act !== ACT.down) ?? w.heroes.find((h) => h.on);
  const h = w.heroes[seat];
  if (!h || h.on || !beside) return;
  const { x, y, homeX, homeY, grounded } = beside;
  Object.assign(h, newHero(hero, w.tune), { x, y, homeX, homeY, grounded, safe: 110 });
}
