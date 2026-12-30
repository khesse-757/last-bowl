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

/** The punching bag of the Back Room. Always there, never in the way. */
export function hangBag(w: World): void {
  if (w.room.name === 'kitchen' && !w.foes.some((f) => f.kind === FOE.dummy)) spawnFoe(w, FOE.dummy, w.room.start + 130, FLOOR);
}

/** One more of them, please, from the far side. The usual partners stay away from then on, so it is only ever the ones you asked for. */
export function summon(w: World, kind: number): void {
  if (!w.room.practice || fighters(w).filter((f) => f.kind !== FOE.dummy).length >= PARTNERS.length) return;
  w.run.a = 1;
  const { x } = w.heroes.find((h) => h.on) ?? { x: 0 };
  const side = x > w.room.width / 2 ? -1 : 1;
  const f = spawnFoe(w, kind, Math.max(14, Math.min(w.room.width - 14, x + side * 210)), FLOOR);
  f.face = -side;
  if (flier(f)) Object.assign(f, { y: FLOOR - 110, grounded: 0 });
  w.emit('rustle', f.x, f.y - 10);
}

/** Everybody goes home, except the punching bag. It lives here. */
export function clearOut(w: World): void {
  w.foes = w.foes.filter((f) => f.kind === FOE.dummy);
  w.missiles = [];
  hangBag(w);
}
