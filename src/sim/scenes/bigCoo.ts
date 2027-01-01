import { hitFoe, hurtHero } from '../combat';
import { FLOOR } from '../rooms';
import { goesOut } from '../ball';
import { FOE, HERO, MODE, SHOT, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { say, thing, things, up, zone, zonesOf, type Goal } from './kit';

/** Her roof, and the gap in front of it. */
export const GAP = { from: 1546, to: 1766 } as const;
export const NEST = { from: 1786, to: 2384, mid: 2085 } as const;
/** The bell she sleeps next to. Somebody will ring it. */
export const HERS = { x: 2085, y: 176, tag: 15, rest: 400, near: 210 } as const;
/** What a bell rung by a Punt does to her, from any distance. */
const LOUD = { rest: 230, damage: 90 } as const;
/** What she does, in `bounces`. */
export const COO = { low: 0, high: 1, drops: 2, peck: 3, gust: 4 } as const;
/** The owner of what pigeons drop. */
export const DROP_OF = 10;
const PLAN = [COO.peck, COO.low, COO.drops, COO.high, COO.peck, COO.gust] as const;
const HOVER = 112;
const [LEFT, RIGHT] = [NEST.from + 44, NEST.to - 44];

export const theCoo = (w: World): Foe | undefined => things(w, FOE.coo)[0];
const calm = (f: Foe, rest: number): void => void Object.assign(f, { mode: MODE.calm, t: 0, rest, vx: 0, cling: 0 });
const angry = (f: Foe): boolean => f.hp < f.max * 0.55;

export const bell = (w: World): Foe | undefined => things(w, FOE.lever).find((f) => f.tag === HERS.tag);
export function hangBell(w: World): void {
  thing(w, FOE.lever, HERS.x, HERS.y, 1, HERS.tag);
}

/** `run.d` counts until the bell hangs again. */
export function nestStep(w: World): void {
  const { run } = w;
  if (run.partT === 30) say(w, 62);
  for (const h of w.heroes) if (h.on) h.x = Math.max(NEST.from + 6, Math.min(NEST.to - 6, h.x));
  if (things(w, FOE.lever).length || ++run.d < HERS.rest) return;
  run.d = 0;
  hangBell(w);
}

/** Right in her ear. From far away it only makes her look, unless SPIDER rings it with a Punt. That one everybody hears. */
export function rungHers(w: World, hers: Foe): void {
  const f = theCoo(w);
  if (!f) return;
  w.emit('shake', HERS.x, HERS.y, -1, 4, 0);
  const ball = w.shots.find((s) => s.kind === SHOT.ball && Math.abs(s.x - hers.x) < 34 && Math.abs(s.y - hers.y + 12) < 44);
  const loud = ball && ball.left && goesOut(ball) ? ball : undefined;
  if (!loud && Math.abs(f.x - HERS.x) > HERS.near) {
    // a ball that only bounced off it does not use it up
    if (ball) w.run.d = HERS.rest - 30;
    return void (f.face = Math.sign(HERS.x - f.x) || 1);
  }
  daze(w, f, loud ? LOUD.rest : 170);
  // her whole head rings, and that hurts
  if (loud)
    hitFoe(w, f, { damage: LOUD.damage, dir: Math.sign(f.x - HERS.x) || 1, push: 0, lift: 0, stunMs: 0, who: loud.owner, from: 'punt' });
}

function daze(w: World, f: Foe, rest: number): void {
  Object.assign(f, { mode: MODE.dazed, t: 0, rest, vx: 0, vy: 0 });
  w.emit('open', f.x, f.y - 50);
}

/** Up there she is a shadow, down here she is a car. Everything she does says so first. */
export function coo(w: World, f: Foe): void {
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  const t = w.tune.coo;
  const to = (x: number, y: number, share = 0.08) => {
    f.x += (x - f.x) * share;
    f.y += (y - f.y) * share;
  };
  f.x = Math.max(LEFT, Math.min(RIGHT, f.x));
  if (f.mode === MODE.dazed) {
    f.y += (FLOOR - f.y) * 0.2;
    if (f.t > f.rest) calm(f, 20);
    return;
  }
  if (f.mode === MODE.slam) {
    f.vy += 0.7;
    f.y = Math.min(FLOOR, f.y + f.vy);
    if (f.y < FLOOR) return;
    w.emit('slam', f.x, FLOOR, -1, 3);
    hits(w, f, t.damage, 34, (o) => o.y > FLOOR - 56);
    // furious, she pulls it out and does it again
    if (angry(f) && f.cling++ < 1) return void Object.assign(f, { mode: MODE.warnSlam, t: 14 });
    return daze(w, f, 90);
  }
  if (f.mode === MODE.warnSlam) {
    if (f.t < 46) to(h?.x ?? f.x, HOVER, 0.13);
    if (f.t > 62) Object.assign(f, { mode: MODE.slam, t: 0, vy: 2 });
    return;
  }
  if (f.mode === MODE.warn) {
    if (f.bounces === COO.drops) to(f.face > 0 ? LEFT : RIGHT, HOVER - 14, 0.1);
    else to(f.face > 0 ? LEFT : RIGHT, f.bounces === COO.low ? FLOOR : f.bounces === COO.high ? FLOOR - 30 : FLOOR - 40, 0.12);
    if (f.t > (angry(f) ? 38 : 48)) Object.assign(f, { mode: MODE.act, t: 0 });
    return;
  }
  if (f.mode === MODE.act) return acts(w, f, h);
  // something else knocked her about: up she goes again
  if (f.mode !== MODE.calm) return calm(f, 20);
  to((h?.x ?? NEST.mid) - Math.sign((h?.x ?? 0) - f.x || 1) * 130, HOVER + Math.sin(w.run.t * 0.08) * 6, 0.04);
  f.face = Math.sign((h?.x ?? 0) - f.x) || 1;
  if (f.rest-- > 0) return;
  f.bounces = PLAN[f.tag % PLAN.length] ?? 0;
  Object.assign(f, { tag: f.tag + 1, t: 0, cling: 0, mode: f.bounces === COO.peck ? MODE.warnSlam : MODE.warn });
  // she starts from the side that is further away from you
  if (h && f.bounces !== COO.peck) f.face = h.x > NEST.mid ? 1 : -1;
  w.emit('warn', f.x, f.y - 50, -1, 1);
}

function acts(w: World, f: Foe, h: Hero | undefined): void {
  const t = w.tune.coo;
  const rest = angry(f) ? 4 : 18;
  if (f.bounces === COO.low || f.bounces === COO.high) {
    f.vx = f.face * (t.speed / 60) * (angry(f) ? 1.25 : 1);
    f.x += f.vx;
    const low = f.bounces === COO.low;
    hits(w, f, t.damage, 38, (o) => (low ? o.y > FLOOR - 34 : o.y > FLOOR - 84 && !o.crouch));
    if (f.x > LEFT && f.x < RIGHT) return;
    f.x = Math.max(LEFT, Math.min(RIGHT, f.x));
    w.emit('slam', f.x, f.y - 20, -1, 1);
    // with a full crew, or in a very bad mood, straight back at the other height
    if ((angry(f) || w.crew > 2) && f.cling++ < 1)
      return void Object.assign(f, { mode: MODE.warn, t: 16, face: -f.face, bounces: low ? COO.high : COO.low });
    return calm(f, rest);
  }
  if (f.bounces === COO.drops) {
    f.x += f.face * 4.4;
    if (f.t % (w.crew > 2 ? 10 : 14) === 2) drop(w, f.x, f.y + 6);
    if (f.x > LEFT && f.x < RIGHT) return;
    return calm(f, rest + 20);
  }
  // wings: everybody goes that way, and what lies around goes too
  const flap = f.t < 110;
  if (flap)
    for (const o of up(w)) {
      // low is how you hold on
      const x = o.x + f.face * t.gust * (o.crouch ? 0.25 : 1);
      o.x = Math.max(NEST.from + 6, Math.min(NEST.to - 6, x));
    }
  if (f.t % 22 === 4 && flap) {
    w.emit('gust', f.x, f.y - 20, -1, 0, f.face);
    drop(w, (h?.x ?? NEST.mid) + f.face * 34, 60);
  }
  if (f.t > 130) calm(f, rest);
}

const drop = (w: World, x: number, y: number): void =>
  void zone(w, ZONE.hazard, Math.max(NEST.from + 8, Math.min(NEST.to - 8, x)), y, 20, 16, { owner: DROP_OF, hp: 0, life: 150 });

function hits(w: World, f: Foe, damage: number, half: number, there: (h: Hero) => boolean): void {
  w.heroes.forEach((h, i) => {
    if (h.on && Math.abs(h.x - f.x) < half + 8 && there(h)) hurtHero(w, i, damage, Math.sign(h.x - f.x) || 1, false, FOE.coo);
  });
}

/** Feathers take most of it until she is dizzy. */
export const cooSoak = (f: Foe): number => (f.mode === MODE.dazed ? 1 : 0.4);

/** SPIDER gets his ball ready for her bell all the while, whatever else he has to do. */
export function cooGuide(w: World, i: number, h: Hero): Goal | null {
  const goal = cooPlan(w, i, h);
  const hangs = bell(w);
  return goal && hangs && h.kind === HERO.spider && theCoo(w)?.mode !== MODE.dazed ? { ...goal, punt: hangs.x } : goal;
}

function cooPlan(w: World, i: number, h: Hero): Goal | null {
  const f = theCoo(w);
  if (!f) return null;
  const gap = f.x - h.x;
  const mess = zonesOf(w, ZONE.hazard, DROP_OF).find((z) => Math.abs(z.x - h.x) < 24);
  if (mess) return { x: h.x + (h.x > mess.x ? 60 : -60), y: h.y, hurry: true };
  if (f.mode === MODE.act && f.bounces <= COO.high && gap * f.vx < 0 && Math.abs(gap) < 120)
    return f.bounces === COO.low ? { x: h.x, y: h.y - 70, hurry: true } : { x: h.x, y: h.y, duck: true };
  if ((f.mode === MODE.warnSlam || f.mode === MODE.slam) && Math.abs(gap) < 50)
    return { x: h.x + (h.x > NEST.mid ? -100 : 100), y: h.y, hurry: true };
  if (f.mode === MODE.dazed) return { x: f.x - (Math.sign(gap) || 1) * 40, y: FLOOR, hit: true };
  const hangs = bell(w);
  // his ball rings it from anywhere
  if (hangs && h.kind === HERO.spider) return { x: hangs.x + (h.x > hangs.x ? 84 : -84), y: FLOOR };
  if (hangs && i === 0 && Math.abs(f.x - HERS.x) < HERS.near - 30) return { x: hangs.x - 16, y: HERS.y, hit: true, hurry: true };
  return { x: f.x - (Math.sign(gap) || 1) * 70, y: FLOOR };
}
