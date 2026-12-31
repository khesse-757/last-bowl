import { isBoss } from './combat';
import { flier, spawnFoe } from './enemies';
import { FLOOR } from './rooms';
import { FOE, type Foe } from './state';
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
  FOE.cheese,
  FOE.porta,
  FOE.dog,
] as const;
/** One, two or three at a time. */
export const AT_ONCE = [1, 2, 3] as const;
/** Steps between somebody going down and the next one coming in. */
const BREAK = 40;
/** How far from the hero they walk in. */
const FAR = 210;

/** The punching bag of the Back Room. Always there, never in the way. */
export function hangBag(w: World): void {
  if (w.room.name === 'kitchen' && !w.foes.some((f) => f.kind === FOE.dummy)) spawnFoe(w, FOE.dummy, w.room.start + 130, FLOOR);
}

/** In a practice room `run.c` has a bit for everybody who keeps coming, and `run.d` says how many at a time. */
export const picked = (w: World, kind: number): boolean => ((w.run.c >> PARTNERS.indexOf(kind as never)) & 1) === 1;
export const atOnce = (w: World): number => Math.max(1, w.run.d);
const partners = (w: World): Foe[] => w.foes.filter((f) => f.kind !== FOE.dummy);

/** Switches somebody on or off. On, he keeps coming, from both sides in turns. Off, he goes home at once. */
export function toggle(w: World, kind: number): void {
  const n = PARTNERS.indexOf(kind as never);
  if (!w.room.practice || n < 0) return;
  // from now on it is only ever the ones you asked for
  Object.assign(w.run, { a: 1, b: 1, c: w.run.c ^ (1 << n) });
  sendHome(w, (f) => !picked(w, f.kind === FOE.halfCheese ? FOE.cheese : f.kind));
}

export function setAtOnce(w: World, count: number): void {
  if (!w.room.practice) return;
  Object.assign(w.run, { d: count, b: 1 });
  partners(w).slice(count).forEach((extra) => sendHome(w, (f) => f === extra)); // prettier-ignore
}

/** Everybody goes home, except the punching bag. It lives here. */
export function clearOut(w: World): void {
  Object.assign(w.run, { a: 1, c: 0 });
  sendHome(w, () => true);
  w.missiles = [];
  hangBag(w);
}

function sendHome(w: World, who: (f: Foe) => boolean): void {
  w.foes = w.foes.filter((f) => {
    if (f.kind === FOE.dummy || !who(f)) return true;
    w.emit('poof', f.x, f.y - 12, -1, f.kind);
    return false;
  });
}

/** Every step in a practice room: whoever is missing comes in, the picked ones one after the other. */
export function stepPartners(w: World): void {
  const { run } = w;
  if (partners(w).length >= atOnce(w)) {
    run.b = BREAK;
    return;
  }
  if (!run.c || --run.b > 0) return;
  // two bosses at once is a different game
  const boss = w.foes.some(isBoss);
  const list = PARTNERS.filter((kind) => picked(w, kind) && !(boss && isBoss({ kind } as Foe)));
  const kind = list[run.partT % Math.max(1, list.length)];
  if (kind === undefined) return;
  comeIn(w, kind, run.partT % 2 ? -1 : 1);
  run.partT++;
  run.b = BREAK / 2;
}

function comeIn(w: World, kind: number, side: number): void {
  const { x } = w.heroes.find((h) => h.on) ?? { x: 0 };
  const inside = (at: number) => Math.max(14, Math.min(w.room.width - 14, at));
  // from the other side when this one has no room to walk in
  const from = Math.abs(inside(x + side * FAR) - x) < 100 ? -side : side;
  const f = spawnFoe(w, kind, inside(x + from * FAR), FLOOR);
  f.face = -from;
  if (flier(f)) Object.assign(f, { y: FLOOR - 110, grounded: 0 });
  w.emit('rustle', f.x, f.y - 10);
}
