import { fighters } from './scenes/kit';
import { flier, spawnFoe } from './enemies';
import { FLOOR } from './rooms';
import { FOE } from './state';
import type { World } from './world';

/** Who can be asked for in the training room, in the order the game brings them. */
export const PARTNERS = [
  FOE.sock,
  FOE.cologne,
  FOE.bug,
  FOE.raccoon,
  FOE.rat,
  FOE.duster,
  FOE.can,
  FOE.flies,
  FOE.washer,
  FOE.crop,
] as const;

/** One more of them, please, from the far side. The usual partners stay away until `clearOut`. */
export function summon(w: World, kind: number): void {
  if (!w.room.practice || fighters(w).length >= PARTNERS.length) return;
  w.run.a = 1;
  w.foes = w.foes.filter((f) => f.kind !== FOE.dummy);
  const { x } = w.heroes.find((h) => h.on) ?? { x: 0 };
  const side = x > w.room.width / 2 ? -1 : 1;
  const f = spawnFoe(w, kind, Math.max(14, Math.min(w.room.width - 14, x + side * 210)), FLOOR);
  f.face = -side;
  if (flier(f)) Object.assign(f, { y: FLOOR - 110, grounded: 0 });
  w.emit('rustle', f.x, f.y - 10);
}

export function clearOut(w: World): void {
  w.foes = [];
  w.missiles = [];
}
