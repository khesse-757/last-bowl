import { lose } from '../bowls';
import { spiceOf } from '../combat';
import { FLOOR } from '../rooms';
import { ACT, CAUSE, FOE, MODE, ZONE, type Hero } from '../state';
import type { World } from '../world';
import { STEP, SUMMIT } from './finale';
import { glide, thing, up, zone, zonesOf, type Goal } from './kit';
import { theMoon } from './moon';

/** The street, on its way up. Middle, height and width of every piece, from the bottom to the top. `look` is what it used to be. */
export const LOOKS = { van: 0, awning: 1, lamp: 2, table: 3, bell: 4, bus: 5, roof: 6, cart: 7, sign: 8 } as const;
const L = LOOKS;
export const PIECES = [
  [300, 186, 120, L.van], [440, 142, 92, L.awning], [330, 98, 72, L.table], [210, 54, 92, L.cart], [325, 10, 72, L.lamp],
  [455, -34, 124, L.bus], [570, -78, 72, L.bell], [450, -122, 92, L.awning], [330, -166, 72, L.table], [210, -210, 92, L.sign],
  [325, -254, 72, L.lamp], [450, -298, 120, L.van], [570, -342, 72, L.bell], [455, -388, 92, L.cart], [335, -438, 92, L.sign],
] as const; // prettier-ignore
/** The last piece is a whole roof, with room for four and a moon. */
export const TOP = { x: 380, y: SUMMIT + 8, w: 330 } as const;
const PIECE = 11;
/** Touching it costs a bowl, and this is how much air you get after that. */
const AIR = 175;
const PACE = 0.5;

export const pieceY = (n: number): number => PIECES[n]?.[1] ?? TOP.y;

export function ascentStart(w: World): void {
  w.run.a = FLOOR + 90;
  PIECES.forEach(([x, y, width], n) => zone(w, ZONE.plat, x, y, width, 8, { owner: PIECE, hp: n }));
  zone(w, ZONE.plat, TOP.x, TOP.y, TOP.w, 10, { owner: PIECE, hp: PIECES.length });
  const crew = w.heroes.filter((h) => h.on);
  crew.forEach((h, n) => Object.assign(h, { x: 280 + n * 16, y: 186, homeX: 300, homeY: 186, vx: 0, vy: 0, grounded: 1, safe: 60 }));
}
/** `hp` of a piece says which one it is. */
export const piecesOf = (w: World) => zonesOf(w, ZONE.plat, PIECE);

const highest = (w: World): number => Math.min(...up(w).map((h) => h.y), FLOOR);

/** `a` is how high the Stink is. */
export function ascent(w: World, there: () => void): void {
  const { run } = w;
  const t = run.partT;
  for (const z of piecesOf(w)) {
    const n = z.hp;
    if (n >= PIECES.length) continue;
    const [x, y] = PIECES[n]!;
    // they hang in the breath: a little to the side, a little up and down
    glide(w, z, x + Math.sin(t * 0.021 + n * 1.9) * 9 - z.x, y + Math.sin(t * 0.034 + n * 2.3) * 3 - z.y);
  }
  const low = Math.max(...up(w).map((h) => h.y), highest(w));
  const gap = run.a - low;
  run.a -= t < 80 ? 0 : (PACE * (gap < 60 ? 0.6 : 1) + Math.max(0, (gap - 150) * 0.012)) * spiceOf(w).climb * (w.crew > 1 ? 0.9 : 1);
  run.a = Math.max(run.a, TOP.y + 74);
  if (gap < 90 && t % 30 === 0) w.emit('gurgle', 380, run.a, -1, Math.round(Math.max(1, gap)));
  // crumbs, because it eats with its mouth open. First the shadow, then the crumb
  if (t > 120 && t % (w.crew > 2 ? 62 : 96) === 0) {
    const crew = up(w);
    const h = crew[Math.floor(t / 96) % Math.max(1, crew.length)];
    if (h && h.y > TOP.y + 90) zone(w, ZONE.hazard, h.x, h.y - 200, 20, 16, { owner: 5, hp: 0, life: 110 });
  }
  catches(w);
  if (up(w).length && up(w).every((h) => h.y < TOP.y + 4 && h.grounded)) there();
}

export function catches(w: World): void {
  w.heroes.forEach((h, i) => {
    if (!h.on || h.y < w.run.a || h.act === ACT.signature) return;
    if (h.act === ACT.ledge) h.act = ACT.free;
    lose(w, i, CAUSE.stink);
    w.run.a = Math.max(w.run.a, Math.min(highest(w) + 120, h.y + 120));
  });
}

/** Back on the lowest piece that is still dry, or next to a friend who is higher up. */
export function lifted(w: World, h: Hero): void {
  const friend = up(w).filter((o) => o !== h && o.y < w.run.a - 60).sort((a, b) => b.y - a.y)[0]; // prettier-ignore
  const dry = piecesOf(w).filter((z) => z.y < w.run.a - 70).sort((a, b) => b.y - a.y)[0]; // prettier-ignore
  const z = friend ? piecesOf(w).reduce((a, b) => (Math.abs(b.y - friend.y) < Math.abs(a.y - friend.y) ? b : a)) : dry;
  if (!z) return;
  Object.assign(h, { x: z.x, y: z.y, homeX: z.x, homeY: z.y, vx: 0, vy: 0, grounded: 1 });
  w.run.a = Math.max(w.run.a, z.y + AIR);
}

export function lastStart(w: World): void {
  const crew = w.heroes.filter((h) => h.on);
  for (const h of crew) Object.assign(h, { special: 100, hp: Math.max(h.hp, 60) });
  const f = theMoon(w) ?? thing(w, FOE.moon, 470, TOP.y + 6, 60);
  Object.assign(f, { x: 470, y: TOP.y + 6, hp: 60, max: 60, mode: MODE.dazed, face: -1, vx: 0, t: 0 });
}

export function lastStep(w: World): void {
  const { run } = w;
  run.a += (TOP.y + 74 - run.a) * 0.04;
  // nobody falls off now
  for (const h of w.heroes)
    if (h.on && h.y > TOP.y + 20) Object.assign(h, { x: TOP.x - 80, y: TOP.y, vy: 0, vx: 0, grounded: 1, safe: 60 });
  // it is over all of you, so there is no wrong way to turn
  const big = w.heroes.find((h) => h.on && h.act === ACT.signature);
  const f = theMoon(w);
  if (big && f) f.x = big.x + big.face * 50;
  // somebody missed with the last one. There is always another
  if (run.partT % 150 === 0) for (const h of up(w)) if (h.act !== ACT.signature) h.special = 100;
}

export function ascentGuide(w: World, i: number, h: Hero, stood = h.homeY): Goal {
  if (w.run.part === STEP.last) return { x: TOP.x - 20 - i * 26, y: TOP.y, hit: true };
  const all = [...piecesOf(w)].sort((a, b) => b.y - a.y);
  const from = h.grounded || h.y > stood + 6 ? h.y : stood;
  const goal = all.find((z) => z.y < from - 12);
  if (!goal) return { x: TOP.x - 80 + i * 30, y: TOP.y };
  const edge = Math.min(goal.w / 2, 12 + (i % 4) * 6);
  return { x: Math.max(goal.x - goal.w / 2 + edge, Math.min(goal.x + goal.w / 2 - edge, h.x)), y: goal.y, hurry: true };
}
