import { toward } from '../body';
import { type Hit } from '../combat';
import { launch } from '../missiles';
import { FOE, MISSILE, MODE, ZONE, type Foe } from '../state';
import { steps } from '../tuning';
import type { World } from '../world';
import { go, warned, type Brain } from './kit';
import { breathe, fork, onShelf, pull, spin, wallsOf } from './washerTricks';

/** `bounces` is the current trick, `tag` is tricks done times ten plus the plates stuck in its throat, `signs` is 1 once it broke free. */
export const TRICK = { plates: 0, foam: 1, breath: 2, forks: 3, spin: 4 } as const;
const PLAN = [TRICK.plates, TRICK.breath, TRICK.foam] as const;
/** Heights of the two slots: jump over the low one, duck under the high one. */
export const SLOTS = [38, 11] as const;
const PLATES = 5;
export const EVERY = 24;
export const plateHigh = (n: number, f: Foe): boolean => [true, false, false, true, false, true][(n + f.tag) % 6] ?? true;
export const stuckIn = (f: Foe): number => f.tag % 10;
/** The door is open while it breathes in, and when it has had enough. That is when shots count. */
export const doorOpen = (f: Foe): boolean => f.mode === MODE.dazed || (f.mode === MODE.act && f.bounces === TRICK.breath);

/** The Dishwasher. Nobody stands still in its room: plates, a wave of hot foam, a deep breath, forks for the shelves, and at half health it breaks free. */
export const washer: Brain = (w, f, hero, slot, pace) => {
  const t = w.tune.washer;
  const dx = hero.x - f.x;
  if (f.mode === MODE.dazed) {
    f.vx = toward(f.vx, 0, 0.1);
    if (f.t < steps(t.openMs)) return;
    f.tag -= stuckIn(f);
    return done(w, f);
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) {
    f.vx = 0;
    if (f.bounces === TRICK.breath) pull(w, f, t.pull * 0.4);
    // the forks follow you until the last moment
    if (f.bounces === TRICK.forks) f.face = Math.sign((onShelf(w, f) ?? hero).x - f.x) || f.face;
    if (warned(f, t.warnMs, pace)) go(f, f.mode === MODE.warn ? MODE.act : MODE.slam);
    return;
  }
  if (f.mode === MODE.act) {
    if (f.bounces === TRICK.plates) return plates(w, f);
    const over = f.bounces === TRICK.breath ? breathe(w, f) : f.bounces === TRICK.forks ? fork(w, f) : spin(w, f);
    return over && f.mode === MODE.act ? done(w, f) : undefined;
  }
  if (f.mode === MODE.slam) return foam(w, f);
  // shuffles after you on its little feet
  f.face = Math.sign(dx) || f.face;
  if (f.grounded && f.t % 24 === 0)
    Object.assign(f, { vy: -1.7, grounded: 0, vx: (Math.abs(dx) > 150 ? 1 : Math.abs(dx) < 90 ? -0.8 : 0) * f.face * 1.5 * pace });
  if (f.grounded) f.vx = toward(f.vx, 0, 0.2);
  if (f.rest > 0 || !f.grounded || slot < 0) return;
  start(w, f);
};

/** Half dead it breaks free, once. Somebody on a shelf gets the forks. Everything else goes in turns. */
function start(w: World, f: Foe): void {
  const n = Math.floor(f.tag / 10);
  if (!f.signs && f.hp < f.max / 2) {
    f.signs = 1;
    f.bounces = TRICK.spin;
  } else if (onShelf(w, f) && f.bounces !== TRICK.forks) f.bounces = TRICK.forks;
  else {
    f.bounces = PLAN[n % PLAN.length] ?? 0;
    f.tag = ((n + 1) % 24) * 10 + stuckIn(f);
  }
  go(f, f.bounces === TRICK.foam ? MODE.warnSlam : MODE.warn);
  w.emit('warn', f.x, f.y - 86);
  w.emit('windup', f.x, f.y - 40, -1, f.kind);
}

function done(w: World, f: Foe): void {
  go(f, MODE.calm);
  f.rest = steps(w.tune.washer.restMs);
}

function plates(w: World, f: Foe): void {
  const n = Math.floor(f.t / EVERY);
  if (f.t % EVERY === 12 && n < PLATES) {
    const y = f.y - SLOTS[plateHigh(n, f) ? 0 : 1];
    // with three or four around it, it serves both sides
    for (const s of w.crew > 2 ? [1, -1] : [1])
      launch(w, { kind: MISSILE.plate, from: f.id, x: f.x + f.face * s * 34, y, vx: (f.face * s * w.tune.washer.plateSpeed) / 60, vy: 0 });
    w.emit('plate', f.x + f.face * 34, y, -1, 0, f.face);
  }
  if (f.t > EVERY * PLATES + 6) done(w, f);
}

/** One wave of it, all the way to the wall. Jump. */
function foam(w: World, f: Foe): void {
  if (f.t === 1) {
    const x = f.x + f.face * 70;
    const [from, to] = wallsOf(w);
    const far = f.face > 0 ? to - x : x - from;
    w.zones.push({
      id: w.id(),
      kind: ZONE.foam,
      owner: 1,
      x,
      y: f.y,
      w: 96,
      h: 14,
      t: 0,
      life: Math.max(60, Math.round(far / 4) + 40),
      hp: f.face,
    });
    w.emit('foam', x, f.y);
  }
  if (f.t > 40) done(w, f);
}

/** A plate back in its mouth counts. Enough of them and it chokes. */
export function washerSoak(w: World, f: Foe, hit: Hit): number {
  if (f.kind !== FOE.washer) return 1;
  if (f.mode === MODE.dazed) return 1;
  // from far away it only tickles, unless the door is open. Up close it is still a steel box
  if (hit.from === 'shot') return doorOpen(f) ? 0.7 : 0.06;
  if (hit.from !== 'back') return 0.45;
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
