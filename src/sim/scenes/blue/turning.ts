import { moveOf } from '../../attack';
import { ACT, HERO, SHOT, SWING, ZONE, type Hero, type Shot, type Zone } from '../../state';
import { steps } from '../../tuning';
import { goesOut, TRIP, turnBack } from '../../ball';
import type { World } from '../../world';
import { up, zone, zonesOf } from '../kit';
import { nearBeam } from './beam';
import { BACK, BEAM, PUSH, TURN } from './plan';

/** Every hero has a way of his own to send a beam back. It takes good timing, and nothing else. */
export function turnedBy(w: World, z: Zone): { who: number; how: number } | null {
  if (z.t < BEAM.follows) return null;
  for (const [who, h] of w.heroes.entries()) {
    if (!h.on || h.act === ACT.down || h.act === ACT.signature) continue;
    if (h.kind === HERO.spider && meets(w, z, who, (s) => s.kind === SHOT.ball && s.look >= TRIP.cannon && goesOut(s)))
      return { who, how: BACK.punt };
    if (h.kind === HERO.ink && meets(w, z, who, (s) => s.kind === SHOT.blast && s.look === 2)) return { who, how: BACK.push };
    if (z.t < TURN.from || z.t > TURN.to || nearBeam(z, h.x, h.y - 24).off > TURN.reach) continue;
    if (h.kind === HERO.jarl && swings(w, h)) return { who, how: BACK.bat };
    if (h.kind === HERO.coach && h.freshT <= TURN.fresh) return { who, how: BACK.card };
  }
  return null;
}

/** The hammer is on its way, or just went through. */
function swings(w: World, h: Hero): boolean {
  if (h.act !== ACT.melee) return false;
  if (h.combo === SWING.air) return true;
  const m = moveOf(w, h);
  return h.t <= steps(m.startMs) + steps(m.hitMs) + 8;
}

/** One of his shots, fresh off his foot or out of his hands, flies into the line. */
function meets(w: World, z: Zone, who: number, fits: (s: Shot) => boolean): boolean {
  const s = w.shots.find((o) => o.owner === who && fits(o) && o.t < 40 && nearBeam(z, o.x, o.y).off < 34);
  if (!s) return false;
  if (s.kind === SHOT.ball) turnBack(s);
  else w.shots = w.shots.filter((o) => o !== s);
  return true;
}

/** Where a beam ends once somebody has turned it: at his hands. */
export function pin(w: World, z: Zone, who: number): void {
  const h = w.heroes[who];
  if (!h) return;
  h.face = Math.sign(z.x - h.x) || h.face;
  Object.assign(z, { w: h.x + h.face * 27, h: h.y - 32 });
}

/** INK holds against it. `owner` is who, `w` is how far he has pushed it, `h` is the tag of the beam. */
export function clash(w: World, z: Zone, who: number): void {
  const h = w.heroes[who];
  if (!h) return;
  h.face = Math.sign(z.x - h.x) || h.face;
  z.t = BEAM.fires;
  zone(w, ZONE.clash, h.x + h.face * 22, h.y - 28, PUSH.from, z.owner, { owner: who, life: PUSH.long });
  w.emit('clash', h.x + h.face * 16, h.y - 28, who, 0, h.face);
}
export const clashOf = (w: World, z: Zone): Zone | undefined => zonesOf(w, ZONE.clash).find((c) => c.h === z.owner);

/** Mash Shoot. Returns 1 when he has won, -1 when he has lost, 0 while they push. */
export function stepClash(w: World, z: Zone, c: Zone): number {
  const h = w.heroes[c.owner];
  z.t = BEAM.fires + 1;
  z.life = BEAM.out;
  if (!h?.on || !up(w).includes(h)) {
    c.life = 0;
    return -1;
  }
  Object.assign(h, {
    vx: 0,
    vy: Math.min(0, h.vy),
    charge: 0,
    shootBuf: 0,
    shootT: 14,
    safe: Math.max(h.safe, 6),
    act: ACT.free,
    crouch: 0,
  });
  h.face = Math.sign(z.x - h.x) || h.face;
  Object.assign(c, { x: h.x + h.face * 22, y: h.y - 28 });
  Object.assign(z, { w: c.x, h: c.y });
  c.w -= PUSH.loses;
  if (h.freshT === 0) {
    c.w += PUSH.press;
    w.emit('push', c.x, c.y, c.owner, Math.round(Math.max(0, Math.min(100, c.w))), h.face);
  }
  const over = c.w >= 100 || c.w <= 0 || c.t >= PUSH.long - 2;
  if (!over) return 0;
  c.life = 0;
  return c.w >= 50 ? 1 : -1;
}
