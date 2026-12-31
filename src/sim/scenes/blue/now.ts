import { isRobot } from '../../bowls';
import { FLOOR } from '../../rooms';
import { addSpecial, isFull } from '../../special';
import { ACT, ZONE, type Hero, type Zone } from '../../state';
import type { World } from '../../world';
import { zone, zonesOf } from '../kit';
import { BOWL, NOW } from './plan';

/** `b` of the run: the low four bits say who has let go of his, the next four whose piece of the mask is off. */
export const landed = (w: World, i: number): boolean => ((w.run.b >> i) & 1) === 1;
export const pieces = (w: World): number => [4, 5, 6, 7].filter((n) => (w.run.b >> n) & 1).length;
export const nowOf = (w: World): Zone | undefined => zonesOf(w, ZONE.now)[0];
/** `w` of the ring is when its gold is over. */
export const isGoldNow = (z: Zone): boolean => z.t >= NOW.gold - NOW.early && z.t <= z.w;

const people = (w: World): number[] => w.heroes.flatMap((h, i) => (h.on && !isRobot(w, i) ? [i] : []));
/** Who may open the ring: a person who is full and has not had his turn. Robots only when no person is waiting for his, or a robot who was down at the wrong moment would hold up everybody forever. */
function ready(w: World): number[] {
  const who = people(w).filter((i) => !landed(w, i));
  const all = who.length ? who : w.heroes.flatMap((h, i) => (h.on ? [i] : []));
  return all.filter((i) => !landed(w, i) && isFull(w.heroes[i] as Hero) && w.heroes[i]!.act !== ACT.down);
}
export const wantsNow = (w: World): boolean => ready(w).length > 0;

export function openNow(w: World): void {
  zone(w, ZONE.now, BOWL.x, BOWL.y, NOW.gold + NOW.wide, 0);
  w.emit('nowring', BOWL.x, BOWL.y);
}

/** May this robot press it? Only into the gold, and only after a person has. */
export function mayLand(w: World, i: number): boolean {
  const z = nowOf(w);
  if (!z || z.t < NOW.gold || !isGoldNow(z) || landed(w, i)) return false;
  const who = people(w);
  // one after the other, so everybody can see them
  const before = w.heroes.some((h, n) => n !== i && h.act === ACT.signature && h.t < 16);
  return !before && (!isRobot(w, i) || !who.length || who.some((n) => landed(w, n)));
}

/** Everybody who let go in this step: into the gold, or into nothing. */
export function presses(w: World): void {
  const z = nowOf(w);
  for (const e of [...w.events]) {
    const h = w.heroes[e.who];
    if (!h) continue;
    if (e.type === 'finish') breaks(w, e.who, h);
    if (e.type !== 'sign' || landed(w, e.who)) continue;
    if (z && isGoldNow(z)) {
      w.run.b |= 1 << e.who;
      z.w = z.t + NOW.chain;
      // friends who are robots have saved theirs for exactly this
      w.heroes.forEach((o, i) => o.on && isRobot(w, i) && !landed(w, i) && addSpecial(w, i, 100));
    } else miss(w, e.who);
  }
  // The Big One ends every signature at once. Whoever was still in the middle of his has landed it all the same
  w.heroes.forEach((h, i) => h.on && h.act !== ACT.signature && breaks(w, i, h));
}

/** His piece of the mask comes off, once. */
function breaks(w: World, i: number, h: Hero): void {
  if (!landed(w, i) || (w.run.b >> (i + 4)) & 1) return;
  w.run.b |= 16 << i;
  w.emit('maskbreak', BOWL.x, BOWL.y - 10, i, pieces(w), h.kind);
  w.emit('shake', BOWL.x, FLOOR, i, 7 + pieces(w) * 2, 0);
}

/** Half of the bar is gone, and there is another round. Never more than that. */
function miss(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  h.special = NOW.left;
  w.emit('missed', h.x, h.y - 60, i);
}

/** Runs the ring. True once it is over, one way or the other. */
export function stepNow(w: World, z: Zone): boolean {
  if (z.t < NOW.gold && z.t % NOW.beat === 1) w.emit('drum', BOWL.x, BOWL.y, -1, Math.floor(z.t / NOW.beat));
  if (z.t === NOW.gold) w.emit('gold', BOWL.x, BOWL.y);
  // it breathes in, and everybody leans toward it a little
  if (z.t < NOW.gold) for (const h of w.heroes) if (h.on && h.grounded && h.act === ACT.free) h.x += Math.sign(BOWL.x - h.x) * 0.3;
  const here = w.heroes.flatMap((h, i) => (h.on ? [i] : []));
  const waits = here.some((i) => !landed(w, i) && (isRobot(w, i) || isFull(w.heroes[i] as Hero)));
  const acts = w.heroes.some((h) => h.on && h.act === ACT.signature);
  if (z.t <= z.w && (waits || acts || !here.some((i) => landed(w, i)))) return false;
  if (acts) return false;
  const some = z.w > NOW.gold + NOW.wide;
  z.life = 0;
  w.zones = w.zones.filter((o) => o !== z);
  if (some) return true;
  for (const i of ready(w)) miss(w, i);
  // and out it goes again, and so does everybody
  w.emit('blown', BOWL.x, BOWL.y + 60);
  for (const h of w.heroes)
    if (h.on && h.act !== ACT.down) Object.assign(h, { vx: (Math.sign(h.x - BOWL.x) || 1) * 6, vy: Math.min(h.vy, -3), grounded: 0 });
  return true;
}
