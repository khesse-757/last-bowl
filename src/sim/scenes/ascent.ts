import { lose } from '../bowls';
import { spiceOf } from '../combat';
import { FLOOR } from '../rooms';
import { ACT, CAUSE, FOE, ZONE, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { BEAM } from './blue/plan';
import { fire, stepBeams } from './blue/beam';
import { slabsDrift, slabsOf } from './blue/flights';
import { chat, TALK, talk } from './blue/voice';
import { SUMMIT } from './finale';
import { glide, spawnIn, up, zone, zonesOf, type Goal } from './kit';

/** The street, on its way up. Middle, height and width of every piece, from the bottom to the top. `look` is what it used to be. */
export const LOOKS = { van: 0, awning: 1, lamp: 2, table: 3, bell: 4, bus: 5, roof: 6, cart: 7, sign: 8 } as const;
const L = LOOKS;
export const PIECES = [
  [300, 186, 120, L.van], [440, 142, 92, L.awning], [330, 98, 72, L.table], [210, 54, 92, L.cart], [325, 10, 72, L.lamp],
  [455, -34, 124, L.bus], [570, -78, 72, L.bell], [450, -122, 92, L.awning], [330, -166, 72, L.table], [210, -210, 92, L.sign],
  [325, -254, 72, L.lamp], [450, -298, 120, L.van], [570, -342, 72, L.bell], [455, -388, 92, L.cart], [335, -434, 92, L.sign],
  [215, -480, 72, L.table], [320, -526, 124, L.bus], [450, -572, 72, L.lamp], [565, -618, 92, L.awning], [450, -664, 72, L.bell], [330, -710, 92, L.cart],
  [205, -754, 72, L.table], [315, -800, 120, L.van], [440, -846, 72, L.lamp], [560, -892, 92, L.sign], [440, -938, 92, L.awning],
] as const; // prettier-ignore
/** The last piece is a whole roof, with room for four and a moon. */
export const TOP = { x: 380, y: SUMMIT + 8, w: 330 } as const;
export const PIECE = 11;
/** Touching it costs a bowl, and this is how much air you get after that. */
const AIR = 175;
const PACE = 0.5;

export const pieceY = (n: number): number => PIECES[n]?.[1] ?? TOP.y;

export function ascentStart(w: World): void {
  w.run.a = FLOOR + 90;
  PIECES.forEach(([x, y, width], n) => zone(w, ZONE.plat, x, y, width, 8, { owner: PIECE, hp: n }));
  zone(w, ZONE.plat, TOP.x, TOP.y, TOP.w, 10, { owner: PIECE, hp: PIECES.length });
  // they come here on a piece of the street of their own. Only somebody who lost is put on the van
  if (slabsOf(w).length) return;
  const crew = w.heroes.filter((h) => h.on);
  crew.forEach((h, n) => Object.assign(h, { x: 280 + n * 16, y: 186, homeX: 300, homeY: 186, vx: 0, vy: 0, grounded: 1, safe: 60 }));
}
/** `hp` of a piece says which one it is. */
export const piecesOf = (w: World) => zonesOf(w, ZONE.plat, PIECE);

const crewHigh = (w: World): number => Math.min(...up(w).map((h) => h.y), FLOOR);
/** A sock that lost its shoe, its street and which way is up. */
export const FLOATS = 77;
export function floats(w: World, f: Foe): boolean {
  if (f.tag !== FLOATS || f.vy < -1) return false;
  f.x += Math.sin(f.t * 0.03 + f.id) * 0.7;
  f.y += 0.8;
  f.vx = 0;
  if (f.y > w.run.a) w.foes = w.foes.filter((o) => o !== f);
  return true;
}

/** Stand on one of these for too long and it turns over. `h` counts, `w` is what is left to stand on. */
export const TURNS = { shakes: 60, over: 104, back: 60, friend: 32 } as const;
/** With friends it holds longer, or the last one always jumps at its belly. */
export const turnsAt = (w: World): number => TURNS.over + (w.crew - 1) * TURNS.friend;
export const turnOf = (z: Zone): number => (z.hp % 4 === 3 && z.h > 8 ? z.h - 8 : 0);
function tips(w: World, z: Zone): void {
  if (z.hp % 4 !== 3) return;
  const on = w.heroes.some((h) => h.on && h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < z.w / 2 + 5);
  const t = turnOf(z);
  if (!t && !on) return;
  z.h++;
  if (t === turnsAt(w) - TURNS.over + TURNS.shakes) w.emit('grunt', z.x, z.y);
  if (t === turnsAt(w)) z.w = -Math.abs(z.w);
  if (t > turnsAt(w) + TURNS.back) Object.assign(z, { h: 8, w: Math.abs(z.w) });
}

/** It looks down at whoever is highest and cuts whatever he stands on in half. */
function beams(w: World): void {
  const t = w.run.partT;
  if (t > 150 && t % 240 === 0) {
    const h = up(w).sort((a, b) => a.y - b.y)[0];
    const z = h && piecesOf(w).filter((o) => o.hp < PIECES.length && o.y > h.y - 6).sort((a, b) => a.y - b.y)[0]; // prettier-ignore
    if (z && z.y > TOP.y + 120) fire(w, { x: z.x + (t % 480 ? 150 : -150), y: z.y - 230 }, 20, { x: z.x, y: z.y });
  }
  stepBeams(w, () => undefined);
  for (const b of zonesOf(w, ZONE.beam)) {
    if (b.t !== BEAM.fires + 4) continue;
    const z = piecesOf(w).filter((o) => o.hp < PIECES.length && o.w > 60).sort((p, q) => Math.hypot(p.x - b.w, p.y - b.h) - Math.hypot(q.x - b.w, q.y - b.h))[0]; // prettier-ignore
    if (!z || Math.hypot(z.x - b.w, z.y - b.h) > 60) continue;
    z.w *= 0.56;
    w.emit('cut', z.x, z.y);
    w.emit('cratebreak', z.x, z.y);
  }
}

const highest = (w: World): number => Math.min(...up(w).map((h) => h.y), FLOOR);

/** `a` is how high the Stink is. */
export function ascent(w: World, there: () => void): void {
  const { run } = w;
  const t = run.partT;
  // they have just come up, so they start to swing slowly
  const swings = Math.min(1, t / 120);
  for (const z of piecesOf(w)) {
    const n = z.hp;
    if (n >= PIECES.length) continue;
    const [x, y] = PIECES[n]!;
    // they hang in the breath, and every third one goes round in a circle
    const [wide, high, pace] = n % 3 === 2 ? [30, 13, 0.03] : [14, 5, 0.023];
    glide(w, z, x + Math.sin(t * pace + n * 1.9) * wide * swings - z.x, y + Math.cos(t * pace + n * 1.9) * high * swings - z.y);
    tips(w, z);
  }
  slabsDrift(w);
  beams(w);
  if (t % 190 === 100 && crewHigh(w) > TOP.y + 150) {
    const f = spawnIn(w, FOE.sock, t % 380 === 100 ? 170 : 600, crewHigh(w) - 210, 0, 0);
    if (f) f.tag = FLOATS;
  }
  chat(w, TALK.climb);
  const low = Math.max(...up(w).map((h) => h.y), highest(w));
  const gap = run.a - low;
  // whoever has just been put back gets a moment to find his feet
  const rests = up(w).some((h) => h.safe > 0 && h.y > low - 4);
  run.a -=
    t < 170 || rests
      ? 0
      : (PACE * (gap < 110 ? (w.crew > 1 ? 0.3 : 0.6) : 1) + Math.max(0, (gap - 150) * 0.012)) *
        spiceOf(w).climb *
        (w.crew > 2 ? 0.5 : w.crew > 1 ? 0.85 : 1);
  run.a = Math.max(run.a, TOP.y + 74);
  if (gap < 90 && t % 30 === 0) w.emit('gurgle', 380, run.a, -1, Math.round(Math.max(1, gap)));
  // crumbs, because it eats with its mouth open. First the shadow, then the crumb
  if (t > 120 && t % (w.crew > 2 ? 80 : 96) === 0) {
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
    // Big Coo catches everybody once. `b` remembers whom
    if (!((w.run.b >> i) & 1)) {
      w.run.b += 1 << i;
      lifted(w, h);
      Object.assign(h, { safe: 110, act: ACT.free });
      w.emit('coocatch', h.x, h.y, i);
      if (w.run.b === 1 << i) talk(w, 13);
      return;
    }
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
  // she would never put anybody on a plank that is about to turn, so this one starts over
  if (z.hp % 4 === 3) Object.assign(z, { h: 8, w: Math.abs(z.w) });
  Object.assign(h, { x: z.x, y: z.y, homeX: z.x, homeY: z.y, vx: 0, vy: 0, grounded: 1 });
  w.run.a = Math.max(w.run.a, z.y + AIR);
}

export function ascentGuide(w: World, i: number, h: Hero, stood = h.homeY): Goal {
  const all = [...piecesOf(w)].sort((a, b) => b.y - a.y);
  const from = h.grounded || h.y > stood + 6 ? h.y : stood;
  const goal = all.find((z) => z.y < from - 12);
  if (!goal) return { x: TOP.x - 80 + i * 30, y: TOP.y };
  // upside down there is nothing to stand on: wait for it
  if (goal.w < 0 && h.grounded) return { x: h.x, y: h.y };
  const edge = Math.min(goal.w / 2, 12 + (i % 4) * 6);
  return { x: Math.max(goal.x - goal.w / 2 + edge, Math.min(goal.x + goal.w / 2 - edge, h.x)), y: goal.y, hurry: true };
}
