import { heroHigh, toward } from '../body';
import { hurtHero } from '../combat';
import { go } from '../enemies/kit';
import { FLOOR } from '../rooms';
import { ACT, CAUSE, FOE, HERO, MODE, ZONE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { up, zone } from './kit';

/** What he does, in `bounces`. */
export const CHAMP = { charge: 0, clap: 1, leap: 2, hug: 3, gas: 4, tear: 5 } as const;
const CALM = [CHAMP.charge, CHAMP.clap, CHAMP.hug, CHAMP.leap] as const;
const ANGRY = [CHAMP.gas, CHAMP.charge, CHAMP.hug, CHAMP.leap, CHAMP.clap] as const;
/** The ring. */
export const RING = { from: 1530, to: 2050 } as const;
export const MIDDLE = (RING.from + RING.to) / 2;
const EDGE = 36;
/** Bent over he is this high, so one jump is enough. */
const BENT = 46;
export const AIR = 46;
/** Wink, leg up, and then it leaves. A full second. */
export const GAS = { wink: 78, blow: 60 } as const;
/** The owner of his shockwaves. */
export const WAVE = 8;

/** The Champ. `run.c` is his stagger, 0 to 100, and `run.a` is 1 once the ropes are gone. */
export function champ(w: World, f: Foe): void {
  const t = w.tune.champ;
  const { run } = w;
  const crew = up(w);
  const hero = crew.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  const fast = run.a ? 1.28 : 1;
  // nobody beats him before he has turned round and winked. `run.b` is 1 after that
  if (!run.b) f.hp = Math.max(f.hp, f.max * 0.2);
  // a full bar waits for him to land, and for the two things nobody may miss: the ropes and the wink.
  // Four people hit so fast that he never got round to either, and then nothing could finish him
  const busy =
    f.mode === MODE.slam ||
    (f.bounces === CHAMP.tear && f.mode === MODE.act) ||
    (f.bounces === CHAMP.gas && !!run.a && f.mode === MODE.warn);
  if (run.c >= 100 && !busy) stagger(w, f);
  if (run.c < 100) run.c = f.mode === MODE.dazed ? 0 : Math.max(0, run.c - 0.07);
  if (f.mode === MODE.dazed) {
    f.vx = toward(f.vx, 0, 0.2);
    land(f);
    // a quarter of him at a time. He is a professional
    if (f.t > steps(t.openMs) || f.speed - f.hp > f.max * 0.24) {
      if (f.t < steps(t.openMs)) w.emit('gong', f.x, f.y - 60, -1, 1);
      rest(f, 20);
    }
    return walk(f);
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) return windUp(w, f, hero, fast);
  if (f.mode === MODE.slam) return flying(w, f);
  if (f.mode === MODE.act) return act(w, f, hero, fast);
  f.mode = MODE.calm;
  land(f);
  if (f.rest > 0) f.rest--;
  const dx = (hero?.x ?? MIDDLE) - f.x;
  f.face = Math.sign(dx) || f.face;
  f.vx = toward(f.vx, Math.abs(dx) > 80 ? f.face * pps(t.walk) * 0.55 * fast : 0, 0.12);
  walk(f);
  if (f.rest > 0 || !hero) return;
  if (f.hp < f.max / 2 && !run.a) {
    f.bounces = CHAMP.tear;
    go(f, MODE.act);
    return w.emit('windup', f.x, f.y - 60, -1, f.kind);
  }
  const plan = run.a ? ANGRY : CALM;
  f.bounces = plan[f.tag % plan.length] ?? CHAMP.charge;
  f.tag = (f.tag + 1) % 200;
  // he turns his back on whoever he likes best
  if (f.bounces === CHAMP.gas) f.face = -(Math.sign(dx) || 1);
  go(f, f.bounces === CHAMP.leap ? MODE.warnSlam : MODE.warn);
  w.emit('warn', f.x, f.y - 100);
  w.emit(f.bounces === CHAMP.gas ? 'wink' : 'windup', f.x, f.y - 60, -1, f.kind);
}

const land = (f: Foe): void => void Object.assign(f, { y: FLOOR, vy: 0, grounded: 1 });
const walk = (f: Foe): void => void (f.x = Math.max(RING.from + EDGE, Math.min(RING.to - EDGE, f.x + f.vx)));
function rest(f: Foe, by: number): void {
  go(f, MODE.calm);
  Object.assign(f, { rest: by, vx: 0 });
}
function stagger(w: World, f: Foe): void {
  w.run.c = 0;
  f.speed = f.hp;
  go(f, MODE.dazed);
  land(f);
  f.vx = 0;
  w.emit('slam', f.x, f.y, -1, 3);
  w.emit('open', f.x, f.y - 60);
}

function windUp(w: World, f: Foe, hero: Hero | undefined, fast: number): void {
  const t = w.tune.champ;
  f.vx = 0;
  if (f.bounces === CHAMP.leap) {
    // up on the ropes of the nearest corner. Without ropes he jumps from where he stands
    const corner = w.run.a ? f.x : f.x < MIDDLE ? RING.from + EDGE : RING.to - EDGE;
    f.x += Math.max(-6, Math.min(6, corner - f.x));
    if (!w.run.a) f.y = toward(f.y, FLOOR - 34, Math.abs(corner - f.x) < 8 ? 2.4 : 0);
    if (hero) f.face = Math.sign(hero.x - f.x) || f.face;
  }
  if (f.bounces === CHAMP.gas) {
    w.run.b = 1;
    if (f.t > GAS.wink - 30 && answered(w, f)) return blownOver(w, f);
    if (f.t < GAS.wink) return;
    return go(f, MODE.act);
  }
  if (f.t < steps(t.warnMs) / fast) return;
  if (f.bounces === CHAMP.leap) {
    const to = Math.max(RING.from + EDGE, Math.min(RING.to - EDGE, (hero?.x ?? MIDDLE) + (hero?.vx ?? 0) * 10));
    Object.assign(f, { vx: (to - f.x) / AIR, vy: (FLOOR - f.y) / AIR - (0.42 * AIR) / 2 });
    return go(f, MODE.slam);
  }
  go(f, MODE.act);
  f.cling = 0;
}

function act(w: World, f: Foe, hero: Hero | undefined, fast: number): void {
  const t = w.tune.champ;
  if (f.bounces === CHAMP.charge) return charge(w, f, fast);
  if (f.bounces === CHAMP.hug) return hug(w, f, hero, fast);
  if (f.bounces === CHAMP.clap) {
    f.vx = 0;
    if (f.t === 6) waves(w, f);
    // angry he likes to hear it twice, and with a full crew always
    if (f.t === 40 && (w.run.a || w.crew > 2)) waves(w, f);
    if (f.t > 62) rest(f, steps(t.restMs));
  } else if (f.bounces === CHAMP.gas) {
    if (f.t < 12 && answered(w, f)) return blownOver(w, f);
    if (f.t === 12) w.emit('bigfart', f.x - f.face * 30, f.y - 34, -1, 0, -f.face);
    if (f.t >= 12 && f.t < 44) wall(w, f);
    if (f.t > GAS.blow) rest(f, steps(t.restMs) + 20);
  } else if (f.bounces === CHAMP.tear) {
    f.vx = 0;
    if (f.t === 44) {
      w.run.a = 1;
      f.tag = 0;
      w.emit('ropes', MIDDLE, FLOOR - 40);
      w.emit('shake', f.x, f.y, -1, 6, 0);
    }
    if (f.t > 80) rest(f, 10);
  }
}

/** Head down, once across and back off the ropes. Without ropes he runs out of ring and stumbles. */
function charge(w: World, f: Foe, fast: number): void {
  const t = w.tune.champ;
  f.vx = toward(f.vx, f.face * pps(t.charge) * fast, 0.4);
  const was = f.x;
  walk(f);
  knock(w, f, t.damage, BENT);
  if (f.x !== was || Math.abs(f.vx) < 1) return;
  if (w.run.a) {
    w.run.c = Math.min(99, w.run.c + 30);
    w.emit('slam', f.x, f.y, -1, 2);
    return rest(f, steps(t.restMs) + 40);
  }
  w.emit('twang', f.x + f.face * 20, f.y - 40, -1, 0, f.face);
  if (f.cling++) {
    if (w.crew > 2) waves(w, f);
    return rest(f, steps(t.restMs));
  }
  Object.assign(f, { face: -f.face, vx: -f.vx });
}

/** Arms wide open. Duck and he hugs himself, which is embarrassing. */
function hug(w: World, f: Foe, hero: Hero | undefined, fast: number): void {
  const t = w.tune.champ;
  if (f.cling) {
    // got somebody, or got nobody
    f.vx = 0;
    if (f.t > 44) rest(f, steps(t.restMs));
    return;
  }
  if (hero && f.t < 90) f.face = Math.sign(hero.x - f.x) || f.face;
  f.vx = f.face * pps(t.walk) * 1.25 * fast;
  walk(f);
  const near = w.heroes.findIndex((h) => h.on && h.act !== ACT.down && Math.abs(h.x - f.x) < 34 && h.y > FLOOR - 58);
  const h = w.heroes[near];
  if (h) {
    if (h.crouch) w.run.c = Math.min(100, w.run.c + 48);
    else if (!hurtHero(w, near, t.hug, f.face, false, f.kind)) return;
    else h.vy = -5;
    w.emit('hug', f.x, f.y - 50, near, h.crouch ? 0 : 1);
    f.cling = h.crouch ? 2 : 1;
    f.t = 0;
  } else if (f.t > 170) rest(f, 20);
}

function flying(w: World, f: Foe): void {
  f.vy += 0.42;
  f.y += f.vy;
  walk(f);
  if (f.y < FLOOR) return;
  land(f);
  w.emit('slam', f.x, f.y, -1, 4);
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && Math.abs(h.x - f.x) < 60 && h.y > FLOOR - 34)
      hurtHero(w, i, w.tune.champ.leap, Math.sign(h.x - f.x) || 1, false, f.kind);
  });
  rest(f, 58);
}

function waves(w: World, f: Foe): void {
  w.emit('clap', f.x, f.y - 40);
  w.emit('shake', f.x, f.y, -1, 4, 0);
  for (const s of [-1, 1]) zone(w, ZONE.hazard, f.x + s * 34, FLOOR, 24, 20, { owner: WAVE, hp: s * 4.4, life: 74 });
}

function knock(w: World, f: Foe, damage: number, high: number): void {
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - f.x) > 36 || h.y < f.y - high || h.y - heroHigh(w, h) > f.y) return;
    hurtHero(w, i, damage, f.face, false, f.kind);
  });
}

/** True for whoever stands where it is going to go. */
const behind = (f: Foe, h: Hero): boolean => !!h.on && h.act !== ACT.down && (h.x - f.x) * f.face < 6;

/** Somebody on the wrong side of him farts right back. */
function answered(w: World, f: Foe): boolean {
  const mine = w.gas.puffs.filter(
    (p) => p.owner < 4 && p.age < 24 && (p.x - f.x) * f.face < 6 && Math.abs(p.x - f.x) < 230 && p.y > FLOOR - 120,
  );
  return mine.length > 4 && w.heroes.some((h) => behind(f, h));
}

/** Two clouds meet, and the bigger man loses. */
function blownOver(w: World, f: Foe): void {
  w.emit('bigfart', f.x - f.face * 60, f.y - 40, -1, 1, f.face);
  w.emit('shake', f.x, f.y, -1, 9, f.face);
  f.hp = Math.max(1, f.hp - f.max * 0.14);
  stagger(w, f);
  f.vx = f.face * 7;
}

/** Half the room. There is no jumping over this one. */
function wall(w: World, f: Foe): void {
  w.heroes.forEach((h, i) => {
    if (behind(f, h) && !h.safe) hurtHero(w, i, w.tune.champ.gas, -f.face, false, CAUSE.gas);
  });
}

/** Shots slide off the sweat. What he feels is what lands on him. */
export function champSoak(w: World, f: Foe, from: string, who = -1): number {
  const t = w.tune.champ;
  const share = 1 / Math.sqrt(Math.max(1, w.crew));
  const open = f.mode === MODE.dazed;
  const worth: Record<string, number> = {
    melee: t.smash,
    sky: t.dive,
    support: t.tackle,
    punt: t.punt,
    back: t.dive,
    signature: 100,
    shot: w.heroes[who]?.kind === HERO.coach ? 2.2 : 0.8,
  };
  if (!open) w.run.c = Math.min(100, w.run.c + (worth[from] ?? 0) * share);
  if (from === 'shot' || from === 'gas' || from === 'burn') return open ? 0.9 : 0.1;
  // a ball that hard he does feel, and so does whoever hears it
  if (from === 'punt') return open ? 1.5 : 0.8;
  return open ? 0.8 : 0.4;
}

export const theChamp = (w: World): Foe | undefined => w.foes.find((f) => f.kind === FOE.champ);
