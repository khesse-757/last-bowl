import { heroHigh } from '../body';
import { hurtHero } from '../combat';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { fondueFloor, fondueGuide, fondueStart, fondueStep, snap, stretch } from './fondue';
import { cracks, halvesGuide, halvesStart, halvesStep, halve } from './halves';
import { FIRST, finish, lastHit, might, first, glide, next, say, thing, up, zone, zonesOf, type Goal, type Scene } from './kit';

/** The street in his first fight: this many pixels lower on the right than on the left. */
const DROP = 96;
const WALL = 728;
export const hill = (x: number): number => FLOOR - DROP + (x / 760) * DROP;
/** More friends, more cheese. */
export const tough = (w: World, hp: number): number => hp * (1 + (might(w) - 1) * 1.1);
export const boss = (w: World): Foe | undefined => w.foes.find((f) => f.kind === FOE.cheese && f.mode !== MODE.dying);

function begin(w: World, part: number): void {
  w.zones = w.zones.filter((z) => z.kind < ZONE.solid && z.kind !== ZONE.plat);
  w.foes = w.foes.filter((f) => f.mode === MODE.dying);
  next(w, part);
  if (part === 0) {
    const f = thing(w, FOE.cheese, 96, hill(96), tough(w, 330));
    Object.assign(f, { mode: MODE.calm, face: 1, rest: 70 });
    zone(w, ZONE.plat, 190, hill(190) - 5, 44, 5, { owner: 8 });
  } else if (part === 1) halvesStart(w);
  else if (part === 2) fondueStart(w);
  else {
    // beaten, and it knows it. Everybody has one big one left
    const f = thing(w, FOE.cheese, 380, FLOOR, 60);
    Object.assign(f, { mode: MODE.dazed, face: -1 });
    for (const h of w.heroes)
      if (h.on) Object.assign(h, { special: 100, act: h.act === ACT.down ? ACT.getUp : h.act, hp: Math.max(h.hp, 40) });
    say(w, 32);
  }
}

/** Three fights, one cheese. */
export const cheeseFight: Scene = {
  parts: true,
  start(w, part) {
    begin(w, Math.min(2, part));
  },
  step(w) {
    const { run } = w;
    if (run.part === 0 && run.t === 110) say(w, 27);
    if (run.part === 0) lid(w);
    else if (run.part === 1) halvesStep(w, () => begin(w, 2));
    else if (run.part === 2) fondueStep(w);
    else if (boss(w)) refill(w);
    else if (++run.d > 80) finish(w);
  },
  floor: (w, x) => (w.run.part === 0 ? hill(x) : w.run.part === 2 ? fondueFloor() : FLOOR),
  brain(w, f) {
    if (f.kind === FOE.string) return (stretch(w, f), true);
    if (f.kind === FOE.halfCheese) return (halve(w, f), true);
    if (f.kind !== FOE.cheese) return false;
    if (w.run.part === 0) downhill(w, f);
    return true;
  },
  /** On the hill he has to crack on the wall. In the pot, strings are what hurts. At the end only something big will do. */
  soak(w, f, from) {
    if (f.kind !== FOE.cheese) return 1;
    // at the top of the hill he only laughs about it
    if (w.run.part === 0) return f.mode === MODE.dazed ? 1 : (f.mode === MODE.act ? 0.65 : 0.2) / Math.sqrt(Math.max(1, might(w)));
    if (w.run.part === 2) return from === 'snap' ? 1 : 0.22;
    return from === 'signature' ? 1 : 0;
  },
  killed(w, f, who) {
    if (f.kind === FOE.string) return snap(w, who);
    if (f.kind !== FOE.cheese) return;
    w.emit('crack', f.x, f.y - 24);
    if (w.run.part === 0) begin(w, 1);
    else if (w.run.part === 2) begin(w, 3);
    else lastHit(w, f.x, f.y - 24);
  },
  guide(w, i) {
    const h = w.heroes[i] as Hero;
    if (w.run.part === 1) return halvesGuide(w, i, h);
    if (w.run.part === 2) return fondueGuide(w, i, h);
    const f = boss(w);
    return f ? downhillGuide(h, f) : null;
  },
};

/** Somebody missed with the last one. There is always another. */
function refill(w: World): void {
  if (w.run.partT % 150 === 0) for (const h of up(w)) if (h.act !== ACT.signature) h.special = 100;
}

/** What is left of him, over all three fights. */
export function bossLeft(w: World): number {
  const { part, c } = w.run;
  const f = boss(w);
  const share = f ? Math.max(0, f.hp / f.max) : 0;
  return [0.66 + 0.34 * share, 0.33 + 0.33 * (1 - c / cracks(w)), 0.05 + 0.28 * share, f ? 0.05 : 0][part] ?? 0;
}

export const bump = (w: World, f: Foe, damage: number, half: number, high: number, dir = f.face): void =>
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - f.x) > half + 7 || h.y < f.y - high || h.y - heroHigh(w, h) > f.y) return;
    if (hurtHero(w, i, damage / (1 + (w.crew - 1) * 0.3), dir, false, f.kind)) w.emit('rollhit', h.x, h.y - 20, i);
  });

/** Laughs at the top, rolls down, bounces off the wall and back up. Hit hard on the way down, he cracks on it instead. */
function downhill(w: World, f: Foe): void {
  const need = tough(w, 12);
  // `speed` remembers his health at the start of a roll
  if (f.mode === MODE.calm) {
    f.vx = 0;
    f.face = 1;
    if (f.rest-- > 0) return;
    Object.assign(f, { mode: MODE.warn, t: 0 });
    w.emit('warn', f.x, f.y - 60, -1, 1);
  } else if (f.mode === MODE.warn) {
    f.x -= f.t < 12 ? 0.6 : 0;
    if (f.t > 48) Object.assign(f, { mode: MODE.act, t: 0, vx: 2.2, face: 1, speed: f.hp });
  } else if (f.mode === MODE.act) {
    f.vx = f.face > 0 ? Math.min(6.4, f.vx + 0.11) : f.vx + 0.045;
    f.x += f.vx;
    bump(w, f, 17, 22, 46);
    if (f.face > 0 && f.x > WALL - 24) {
      const cracked = f.speed - f.hp >= need;
      w.emit('slam', f.x + 20, f.y - 12, -1, cracked ? 4 : 2);
      if (cracked) {
        w.emit('crack', f.x + 16, f.y - 24);
        Object.assign(f, { mode: MODE.dazed, t: 0, x: WALL - 25, vx: 0 });
      } else Object.assign(f, { face: -1, vx: -8.0 });
    } else if (f.face < 0 && (f.vx > -0.6 || f.x < 90)) Object.assign(f, { mode: MODE.calm, face: 1, rest: 55, t: 0 });
  } else if (f.mode === MODE.dazed) {
    // sulks on the wall for a while, then trudges back up in a very bad mood
    if (f.t < 170) return void (f.y = hill(f.x));
    Object.assign(f, { mode: MODE.act, t: 0, face: -1, vx: -8.0 });
  } else f.mode = MODE.calm;
  f.y = hill(f.x);
}

/** A trash can lid. Stand on it and it goes, and it does not stop for cheese. */
function lid(w: World): void {
  const [z] = zonesOf(w, ZONE.plat, 8);
  if (!z) return;
  const on = up(w).find((h) => h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < 28);
  if (on) first(w, FIRST.lid, w.heroes.indexOf(on));
  // `hp` is its speed
  z.hp = on || z.hp > 0 ? Math.min(7.4, z.hp + 0.14) : 0;
  const to = Math.min(WALL - 20, z.x + z.hp);
  glide(w, z, to - z.x, hill(to) - 5 - z.y);
  const f = boss(w);
  if (z.hp > 2 && f && Math.abs(f.x - z.x) < 44) {
    const who = on ? w.heroes.indexOf(on) : 0;
    w.emit('clang', z.x, z.y - 10);
    f.hp = Math.max(1, f.hp - tough(w, 40));
    f.flash = 4;
    if (f.mode === MODE.act) Object.assign(f, { vx: 6.4, face: 1 });
    if (on) Object.assign(on, { vy: -6, grounded: 0, safe: 40 });
    w.emit('shake', z.x, z.y, who, 5, 1);
  } else if (to < WALL - 20) return;
  // it comes back to the top, because somebody up there is on our side
  Object.assign(z, { x: 190, y: hill(190) - 5, hp: 0 });
}

function downhillGuide(h: Hero, f: Foe): Goal {
  const gap = f.x - h.x;
  if (f.mode === MODE.act && Math.abs(gap) < 96 && gap * f.vx < 0) return { x: h.x, y: h.y - 70, hurry: true };
  if (f.mode === MODE.act || f.mode === MODE.warn) return { x: Math.min(560, Math.max(260, h.x)), y: h.y, hit: Math.abs(gap) < 130 };
  return { x: f.x - Math.sign(gap || 1) * 34, y: f.y, hit: true };
}
