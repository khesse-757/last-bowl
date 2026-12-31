import { groundBelow, heroHigh, toward } from '../body';
import { hurtHero } from '../combat';
import { spawnFoe } from '../enemies';
import { go } from '../enemies/kit';
import { lob } from '../missiles';
import { ACT, FOE, MISSILE, MODE, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { deckOf, left, right, NEAR } from './convoy';
import { SHOOK, spawnIn, up } from './kit';
import { HOG_SEES, HOG_TALE } from './beats';
import { ashamed } from './tales';

/** Lance high: duck. Lance low: jump. Then he bumps the truck, or throws what he ran over. In `bounces`. */
export const HOG = { high: 0, low: 1, ram: 2, toss: 3 } as const;
const PLAN = [HOG.toss, HOG.high, HOG.ram, HOG.low, HOG.toss, HOG.low, HOG.ram, HOG.high] as const;
/** How far the plunger reaches in front of him. */
export const LANCE = 66;
/** The step of a bump that hurts. */
export const BUMP = 9;
/** So many of his own things in the face, and he has to stop for a moment. */
const RETURNS = 3;

export function hogComing(w: World): void {
  const f = spawnFoe(w, FOE.hog, left(deckOf(w)) - 330, NEAR);
  Object.assign(f, { face: 1, rest: HOG_TALE.end - HOG_TALE.flyer + 100, tag: 0, hp: f.max * (1 + 0.45 * (w.crew - 1)) });
  f.max = f.hp;
  w.emit('beep', f.x, f.y - 40, -1, 3);
}

/** He looks up at the cab, and there is dinner, inside somebody who is not us. So he spins out, salutes, and gives us the road. */
export function sorryHog(w: World): void {
  const t = w.run.partT;
  let f = w.foes.find((o) => o.kind === FOE.hog);
  if (t === 1) {
    const [x, face] = [Math.max(170, Math.min(470, f?.x ?? 300)), 1];
    w.foes = w.foes.filter((o) => o !== f);
    f = Object.assign(spawnFoe(w, FOE.hog, x, NEAR), { face, hp: 1, tag: SHOOK, mode: MODE.dazed });
  }
  if (!f) return;
  if (t === HOG_SEES.from) {
    f.mode = MODE.calm;
    w.emit('thought', f.x, f.y - 120, -1, 2);
  }
  if (t >= HOG_SEES.spin && t < HOG_SEES.salute) {
    // round and round, all by himself
    const u = t - HOG_SEES.spin;
    if (u % 9 === 0) f.face = -f.face;
    if (u % 18 === 0) w.emit('skid', f.x, f.y, -1, 1, f.face);
    f.x -= 0.9;
  }
  if (t === HOG_SEES.salute) {
    f.face = 1;
    w.emit('beep', f.x, f.y - 40, -1, 3);
  }
  ashamed(w, f, HOG_SEES, 13);
  if (t > HOG_SEES.off) f.x -= (t - HOG_SEES.off) * 0.24;
}

/** The Road Hog. He rides beside the truck, so all of him can be hit all the time, and only what he does can hurt. */
export function hog(w: World, f: Foe): void {
  if (f.tag === SHOOK) return;
  const t = w.tune.hog;
  const z = deckOf(w);
  const crew = up(w);
  const hero = crew.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  f.y = NEAR - (w.run.b > 1 && w.run.t % 9 < 2 ? 1 : 0);
  f.grounded = 1;
  const pull = (x: number, most: number) => {
    f.vx = Math.max(-most, Math.min(most, (x - f.x) * 0.08));
    f.x += f.vx;
  };
  if (f.mode === MODE.dazed) {
    pull(f.x, 0);
    if (f.t > steps(t.openMs)) rest(f, t.restMs);
    return;
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) return windUp(w, f, hero?.x ?? z.x, pull);
  if (f.mode === MODE.act) {
    if (f.bounces <= HOG.low) return joust(w, f);
    return f.bounces === HOG.ram ? bump(w, f) : toss(w, f, hero?.x ?? z.x);
  }
  f.mode = MODE.calm;
  if (f.rest > 0) f.rest--;
  // up close, on the side he is on, where a hammer reaches him too
  pull(f.tag % 2 ? right(z) - 70 : left(z) + 70, 3.4);
  if (hero) f.face = Math.sign(hero.x - f.x) || f.face;
  if (f.rest > 0 || !hero) return;
  f.bounces = PLAN[f.tag % PLAN.length] ?? HOG.toss;
  f.tag = (f.tag + 1) % 200;
  if (f.bounces <= HOG.low) f.face = f.x < z.x ? 1 : -1;
  w.run.a = f.hp < f.max / 2 ? 1 : 0;
  go(f, f.bounces === HOG.ram ? MODE.warnSlam : MODE.warn);
  w.emit('warn', f.x, f.y - 116);
  w.emit('windup', f.x, f.y - 86, -1, f.kind);
  // a crew that is big enough gets company from above
  if (w.crew > 2 && f.bounces <= HOG.low) spawnIn(w, FOE.duster, z.x, 40, 0, 0);
}

function rest(f: Foe, ms: number): void {
  go(f, MODE.calm);
  f.rest = steps(ms);
}

function windUp(w: World, f: Foe, x: number, pull: (x: number, most: number) => void): void {
  const z = deckOf(w);
  const t = w.tune.hog;
  // a joust needs a run up, a bump needs somebody to stand there
  if (f.bounces <= HOG.low) pull(f.face > 0 ? left(z) - 64 : right(z) + 64, 5);
  else if (f.bounces === HOG.ram) pull(Math.max(left(z) + 40, Math.min(right(z) - 40, x)), 3);
  if (f.t < steps(t.warnMs)) return;
  go(f, MODE.act);
  // bits of who was hit in this pass
  f.hits = 0;
}

/** All the way along the deck. Whoever is still standing at the wrong height gets plunged. */
function joust(w: World, f: Foe): void {
  const z = deckOf(w);
  f.vx = toward(f.vx, f.face * pps(w.tune.hog.speed), 0.8);
  f.x += f.vx;
  const [top, foot] = f.bounces === HOG.high ? [z.y - 62, z.y - 37] : [z.y - 20, z.y - 4];
  w.heroes.forEach((h, i) => {
    const gap = (h.x - f.x) * f.face;
    if (!h.on || h.act === ACT.down || f.hits & (1 << i) || gap < 0 || gap > LANCE) return;
    if (h.y < top || h.y - heroHigh(w, h) > foot) return;
    if (hurtHero(w, i, w.tune.hog.damage, f.face, false, f.kind)) f.hits |= 1 << i;
  });
  if (f.face > 0 ? f.x < right(z) - 30 : f.x > left(z) + 30) return;
  if (w.run.a) {
    // angry: straight back again, at the other height
    w.run.a = 0;
    Object.assign(f, { face: -f.face, bounces: f.bounces ? HOG.high : HOG.low });
    w.emit('windup', f.x, f.y - 86, -1, f.kind);
    return go(f, MODE.warn);
  }
  f.vx = 0;
  w.emit('skid', f.x, f.y, -1, 1, f.face);
  // nobody was in the way, so the plunger finds something else to stick to
  if (f.hits) return rest(f, w.tune.hog.restMs);
  go(f, MODE.dazed);
  w.emit('slam', f.x + f.face * LANCE, z.y - 10, -1, 2);
}

/** Shoulder first into the side of the truck. Be in the air when it happens. */
function bump(w: World, f: Foe): void {
  const z = deckOf(w);
  if (f.t === BUMP) {
    w.emit('slam', f.x, z.y, -1, 3);
    w.emit('crash', f.x, z.y + 10);
    w.heroes.forEach((h, i) => {
      if (!h.on || !h.grounded || Math.abs(h.x - f.x) > w.tune.hog.bumpReach) return;
      hurtHero(w, i, w.tune.hog.bump, Math.sign(h.x - f.x) || 1, false, f.kind);
    });
  }
  if (f.t > 34) rest(f, w.tune.hog.restMs);
}

function toss(w: World, f: Foe, x: number): void {
  const z = deckOf(w);
  const n = (f.t - 8) / 20;
  if (Number.isInteger(n) && n >= 0 && n < 3 + (w.crew > 2 ? 2 : 0)) {
    const to = Math.max(left(z) + 10, Math.min(right(z) - 10, x + (n - 1) * 46));
    lob(w, MISSILE.junk, f.id, f.x + f.face * 14, f.y - 100, to, groundBelow(w, to, z.y - 6), 52);
    w.emit('lob', f.x, f.y - 96, -1, 0, f.face);
  }
  if (f.t > 110) rest(f, w.tune.hog.restMs);
}

/** Shots tickle through all that leather until the plunger is stuck. His own things thrown back do not. */
export function hogSoak(w: World, f: Foe, from: string): number {
  if (from === 'back' && ++w.run.c >= RETURNS && f.mode !== MODE.dazed) {
    w.run.c = 0;
    go(f, MODE.dazed);
  }
  return f.mode === MODE.dazed || from === 'back' ? 1 : 0.75;
}
