import { HERO_SIZE, toward } from '../body';
import { hurtHero, type Hit } from '../combat';
import { launch } from '../missiles';
import { ACT, FOE, MISSILE, MODE, ZONE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, warned, type Brain } from './kit';

/** `bounces` is the current trick, `tag` is tricks done times ten plus the plates stuck in its throat. */
export const TRICK = { plates: 0, foam: 1, swallow: 2 } as const;
const PLAN = [TRICK.plates, TRICK.foam, TRICK.plates, TRICK.swallow] as const;
/** Heights of the two slots: jump over the low one, duck under the high one. */
export const SLOTS = [38, 11] as const;
const PLATES = 6;
const EVERY = 27;
export const plateHigh = (n: number, f: Foe): boolean => [true, false, false, true, false, true][(n + f.tag) % 6] ?? true;
export const stuckIn = (f: Foe): number => f.tag % 10;

/** The Dishwasher: plates high and low, a floor of hot foam, and a door that wants to eat you. */
export const washer: Brain = (w, f, hero, slot, pace) => {
  const t = w.tune.washer;
  const dx = hero.x - f.x;
  if (f.mode === MODE.dazed) {
    f.vx = toward(f.vx, 0, 0.1);
    if (f.t < steps(t.openMs)) return;
    f.tag -= stuckIn(f);
    return done(f, steps(t.restMs));
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) {
    f.vx = 0;
    if (f.bounces === TRICK.swallow) suck(w, f, 0.7);
    if (warned(f, t.warnMs, pace)) go(f, f.mode === MODE.warn ? MODE.act : MODE.slam);
    return;
  }
  if (f.mode === MODE.act) return f.bounces === TRICK.plates ? plates(w, f) : swallow(w, f);
  if (f.mode === MODE.slam) return foam(w, f);
  // shuffles after you on its little feet
  f.face = Math.sign(dx) || f.face;
  if (f.grounded && f.t % 24 === 0)
    Object.assign(f, { vy: -1.7, grounded: 0, vx: (Math.abs(dx) > 150 ? 1 : Math.abs(dx) < 90 ? -0.8 : 0) * f.face * 1.5 * pace });
  if (f.grounded) f.vx = toward(f.vx, 0, 0.2);
  if (f.rest > 0 || !f.grounded || slot < 0) return;
  f.bounces = PLAN[Math.floor(f.tag / 10) % PLAN.length] ?? 0;
  f.tag = ((Math.floor(f.tag / 10) + 1) % 24) * 10 + stuckIn(f);
  go(f, f.bounces === TRICK.foam ? MODE.warnSlam : MODE.warn);
  w.emit('warn', f.x, f.y - 86);
  w.emit('windup', f.x, f.y - 40, -1, f.kind);
};

function done(f: Foe, rest: number): void {
  go(f, MODE.calm);
  f.rest = rest;
}

function plates(w: World, f: Foe): void {
  const n = Math.floor(f.t / EVERY);
  if (f.t % EVERY === 12 && n < PLATES) {
    const y = f.y - SLOTS[plateHigh(n, f) ? 0 : 1];
    // with three or four around it, it serves both sides
    for (const s of w.crew > 2 ? [1, -1] : [1])
      launch(w, { kind: MISSILE.plate, from: f.id, x: f.x + f.face * s * 34, y, vx: f.face * s * 3.1, vy: 0 });
    w.emit('plate', f.x + f.face * 34, y, -1, 0, f.face);
  }
  if (f.t > EVERY * PLATES + 20) done(f, steps(w.tune.washer.restMs));
}

/** The foam runs out from under it, along the floor. Up is the way out. */
function foam(w: World, f: Foe): void {
  if (f.t === 1) {
    const x = Math.max(80, Math.min(w.room.width - 80, f.x + f.face * 118));
    w.zones.push({ id: w.id(), kind: ZONE.foam, owner: 0, x, y: f.y, w: 168, h: 14, t: 0, life: 130, hp: f.face });
    w.emit('foam', x, f.y);
  }
  if (f.t > 70) done(f, steps(w.tune.washer.restMs));
}

function suck(w: World, f: Foe, pull: number): void {
  for (const h of w.heroes) {
    const ahead = (h.x - f.x) * f.face;
    if (h.on && h.act !== ACT.down && ahead > 20 && ahead < 170 && h.y > f.y - 60) h.x -= f.face * pull;
  }
}

/** Breathes in, then the door snaps shut. Who is inside gets a full wash and a free flight. */
function swallow(w: World, f: Foe): void {
  if (f.t < 34) return suck(w, f, 1.5);
  if (f.t === 34) {
    w.emit('doorsnap', f.x + f.face * 40, f.y - 30, -1, 0, f.face);
    w.heroes.forEach((h, i) => {
      const ahead = (h.x - f.x) * f.face;
      if (h.on && ahead > 0 && ahead < 62 + (HERO_SIZE[h.kind]?.half ?? 9) && h.y > f.y - 58) spit(w, f, h, i);
    });
  }
  if (f.t > 60) done(f, steps(w.tune.washer.restMs));
}

function spit(w: World, f: Foe, h: Hero, i: number): void {
  if (!hurtHero(w, i, w.tune.washer.swallow, f.face, false, f.kind) || h.act === ACT.down) return;
  Object.assign(h, { vx: f.face * pps(420), vy: -5.5, grounded: 0 });
}

/** A plate back in its mouth counts. Enough of them and it chokes. */
export function washerSoak(w: World, f: Foe, hit: Hit): number {
  if (f.kind !== FOE.washer) return 1;
  if (f.mode === MODE.dazed) return 1;
  if (hit.from !== 'back') return 0.35;
  f.tag++;
  w.emit('gulp', f.x + f.face * 20, f.y - 40, hit.who, stuckIn(f));
  if (stuckIn(f) >= w.tune.washer.chokeAt) {
    go(f, MODE.dazed);
    w.emit('choke', f.x, f.y - 50, hit.who);
  }
  return 1.2;
}

/** Shakes, rattles, and gives back every plate it ever ate. True while that goes on. */
export function washerDies(w: World, f: Foe): boolean {
  if (f.kind !== FOE.washer) return false;
  if (f.t % 6 === 0) w.emit('splat', f.x - 40 + ((f.t * 13) % 80), f.y - 30 - ((f.t * 17) % 60), -1, MISSILE.plate);
  if (f.t < 90) return true;
  w.foes = w.foes.filter((o) => o !== f);
  w.emit('kaboom', f.x, f.y - 34, -1, 70);
  w.emit('bosscrash', f.x, f.y, -1, f.kind);
  return true;
}
