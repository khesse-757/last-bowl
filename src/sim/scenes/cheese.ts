import { overFliers } from './crumbs';
import { heroHigh } from '../body';
import { hurtHero } from '../combat';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { ascent, ascentGuide, ascentStart, lastStart, lastStep, lifted, TOP } from './ascent';
import { becomes, dinner, LENGTHS, melts, OLD, over, splits } from './changes';
import { DOWN, FIGHTS, POT, STEP, SUMMIT, WALLS, watch } from './finale';
import { fondueFloor, fondueGuide, fondueStart, fondueStep, snap, stretch } from './fondue';
import { friends, waiting } from './friends';
import { cracks, halvesGuide, halvesStart, halvesStep, halve } from './halves';
import { checkpoint, finish, lastHit, might, next, say, thing, zone, type Goal, type Scene } from './kit';
import { BELL, ENDS, HOVER, moonGuide, rung, sky, skyStart, skyStep, street, theMoon } from './moon';
import { wheel, wheelGuide } from './wheel';

/** More friends, more cheese. */
export const tough = (w: World, hp: number): number => hp * (1 + (might(w) - 1) * 1.1);
export const boss = (w: World): Foe | undefined => w.foes.find((f) => f.kind === FOE.cheese && f.mode !== MODE.dying);

/** Clears the table and sets it for the next course. What the crew looks at stays where it is. */
function begin(w: World, part: number): void {
  const bell = w.foes.some((f) => f.kind === FOE.lever);
  const moon = theMoon(w);
  const keep = part === STEP.splits || part === STEP.melts || (moon && part > STEP.sky);
  w.foes = w.foes.filter(
    (f) => f.mode === MODE.dying || (keep && f.kind !== FOE.lever && (f.kind === FOE.moon || !moon) && f.kind !== FOE.string),
  );
  // the roofs hold until the moon has come through them
  const roofs = part === STEP.falls;
  const { b, c } = w.run;
  w.zones = w.zones.filter((z) => z.kind < ZONE.solid && (roofs || z.kind !== ZONE.plat));
  w.missiles = [];
  next(w, part);
  if (roofs) Object.assign(w.run, { a: bell ? 1 : 0, b, c });
  if (FIGHTS.includes(part)) checkpoint(w, part);
  if (part === STEP.wheel) Object.assign(thing(w, FOE.cheese, OLD, FLOOR, tough(w, 340)), { mode: MODE.calm, face: -1, rest: 40 });
  else if (part === STEP.halves) halvesStart(w);
  else if (part === STEP.pot) fondueStart(w);
  else if (part === STEP.over) w.run.a = 226;
  else if (part === STEP.sky) {
    skyStart(w);
    moonFor(w, 1, HOVER);
  } else if (part === STEP.street) {
    for (const x of [60, 710]) zone(w, ZONE.plat, x, 180, 56, 8, { owner: 1 });
    moonFor(w, ENDS.sky, FLOOR);
  } else if (part === STEP.climb) {
    ascentStart(w);
    moonFor(w, ENDS.street, SUMMIT - 60);
    say(w, 59);
  } else if (part === STEP.last) {
    zone(w, ZONE.plat, TOP.x, TOP.y, TOP.w, 10, { owner: 11, hp: 15 });
    w.run.a = TOP.y + 90;
    lastStart(w);
    say(w, 60);
  }
}

/** The moon, with what is left of it. It is the same one all the way through. */
function moonFor(w: World, share: number, y: number): Foe {
  const f = theMoon(w) ?? thing(w, FOE.moon, POT, y, tough(w, 2900));
  return Object.assign(f, { hp: Math.min(f.hp, f.max * share), mode: MODE.calm, rest: 60, t: 0, vx: 0, vy: 0, bounces: 0, cling: 0 });
}

const CHANGES: Readonly<Record<number, (w: World) => void>> = {
  [STEP.becomes]: becomes,
  [STEP.splits]: splits,
  [STEP.melts]: melts,
  [STEP.over]: over,
  [STEP.falls]: falls,
  [STEP.breath]: breath,
};

/** Enough of the sky. Down it comes, and the roofs come with it. */
function falls(w: World): void {
  const f = theMoon(w);
  const { partT } = w.run;
  if (!f) return;
  f.mode = partT < 54 ? MODE.slam : MODE.dazed;
  if (partT < 26) f.y += (HOVER - 30 - f.y) * 0.1;
  else if (partT < 54) f.y = Math.min(FLOOR, f.y + (partT - 25) * 0.42);
  if (partT !== 54) return;
  f.y = FLOOR;
  w.zones = w.zones.filter((z) => z.kind !== ZONE.plat || z.y > 150);
  w.emit('slam', f.x, FLOOR, -1, 6);
  for (const x of [210, 560]) w.emit('cratebreak', x, 122);
}

/** It takes a breath, and the street goes with it. */
function breath(w: World): void {
  const f = theMoon(w);
  const { partT } = w.run;
  if (partT === 10) w.emit('hush', POT, FLOOR);
  if (partT === 40) w.emit('rumble', POT, FLOOR);
  if (partT === 60) w.emit('inhale', POT, 60);
  if (f && partT > 30) Object.assign(f, { y: f.y - (partT - 30) * 0.07, mode: MODE.warn });
  if (partT > 60)
    for (const h of w.heroes)
      if (h.on) Object.assign(h, { y: Math.min(h.y, FLOOR - (partT - 60) * 0.42), vy: 0, grounded: 0, act: ACT.free });
}

/** One creature, five shapes. Fights and changes take turns, and everybody who loses starts again at the last fight. */
export const cheeseFight: Scene = {
  start: (w, part) => begin(w, FIGHTS.includes(part) ? part : STEP.becomes),
  step(w) {
    const { run } = w;
    const f = theMoon(w);
    const change = CHANGES[run.part];
    if (run.part === STEP.wheel || run.part === STEP.halves || run.part === STEP.street) overFliers(w);
    if (change) {
      change(w);
      if (watch(w, LENGTHS[run.part] ?? 0)) begin(w, run.part + 1);
    } else if (run.part === STEP.dinner) {
      dinner(w);
      if (watch(w, LENGTHS[STEP.dinner] ?? 0, DOWN.camera)) finish(w);
    } else if (run.part === STEP.wheel) {
      for (const h of w.heroes) if (h.on) h.x = Math.max(WALLS.left + 8, Math.min(WALLS.right - 8, h.x));
    } else if (run.part === STEP.halves) halvesStep(w, () => begin(w, STEP.melts));
    else if (run.part === STEP.pot) fondueStep(w);
    else if (run.part === STEP.sky) {
      skyStep(w);
      if (f && f.hp <= f.max * ENDS.sky) begin(w, STEP.falls);
    } else if (run.part === STEP.street && f) {
      friends(w, f);
      if (f.hp <= f.max * ENDS.street && !waiting(w)) begin(w, STEP.breath);
    } else if (run.part === STEP.climb) ascent(w, () => begin(w, STEP.last));
    else if (run.part === STEP.last && f) lastStep(w);
  },
  floor: (w) => (w.run.part === STEP.pot ? fondueFloor() : w.run.part === STEP.climb || w.run.part === STEP.last ? 900 : FLOOR),
  gaps: (w, y) =>
    (w.run.part === STEP.sky || w.run.part === STEP.falls) && Math.abs(y - 122) < 3 ? [w.run.b, w.run.c].filter(Boolean) : [],
  brain(w, f) {
    if (f.kind === FOE.string) return (stretch(w, f), true);
    if (f.kind === FOE.halfCheese) return (w.run.part === STEP.halves && halve(w, f), true);
    if (f.kind === FOE.cheese) return (w.run.part === STEP.wheel && wheel(w, f), true);
    if (f.kind !== FOE.moon) return false;
    if (w.run.part === STEP.sky) sky(w, f);
    else if (w.run.part === STEP.street && !(w.run.b && f.mode !== MODE.dazed)) street(w, f);
    return true;
  },
  /** Open is open. In the pot, strings are what hurts. At the end only something very big will do. */
  soak(w, f, from) {
    const open = f.mode === MODE.dazed;
    if (CHANGES[w.run.part]) return 0;
    if (f.kind === FOE.moon)
      return w.run.part === STEP.last
        ? from === 'signature'
          ? 1
          : 0
        : w.run.part === STEP.climb
          ? 0
          : from === 'signature'
            ? 0.3
            : open
              ? 1
              : from === 'back'
                ? 0.9
                : 0.16;
    if (f.kind !== FOE.cheese) return 1;
    if (w.run.part === STEP.pot) return from === 'snap' ? 1 : 0.22;
    return open ? 1.1 : 0.35;
  },
  spared: (w, f) => f.kind === FOE.moon && w.run.part !== STEP.last,
  killed(w, f, who) {
    if (f.kind === FOE.string) return snap(w, who);
    if (f.kind === FOE.lever && f.tag === BELL.tag) return rung(w);
    if (f.kind === FOE.moon) {
      lastHit(w, f.x, f.y - 60);
      w.emit('burst', f.x, f.y - 60);
      return begin(w, STEP.dinner);
    }
    if (f.kind !== FOE.cheese) return;
    w.emit('crack', f.x, f.y - 24);
    if (w.run.part === STEP.pot) return begin(w, STEP.over);
    // it is not done, it only thinks about it
    const [x, face] = [f.x, f.face];
    begin(w, STEP.splits);
    w.foes = w.foes.filter((o) => o.kind !== FOE.cheese);
    Object.assign(thing(w, FOE.cheese, x, FLOOR, 50), { face, mode: MODE.act });
  },
  rescue(w, h) {
    if (w.run.part === STEP.climb) return lifted(w, h);
    if (w.run.part === STEP.last) Object.assign(h, { x: TOP.x - 80, y: TOP.y, vx: 0, vy: 0, grounded: 1 });
  },
  far: (w) => (w.run.part + 0.5) / 14,
  guide(w, i, stood): Goal | null {
    const h = w.heroes[i] as Hero;
    const { part } = w.run;
    if (part === STEP.halves) return halvesGuide(w, i, h);
    if (part === STEP.pot) return fondueGuide(w, i, h);
    if (part === STEP.sky || part === STEP.street) return moonGuide(w, i, h);
    if (part === STEP.climb || part === STEP.last) return ascentGuide(w, i, h, stood);
    const f = boss(w);
    return part === STEP.wheel && f ? wheelGuide(h, f) : { x: Math.max(70, Math.min(690, h.x)), y: h.y };
  },
};

/** What is left of it, over all of its shapes. Blue Moon has a bar of its own. */
export function bossLeft(w: World): number {
  const { part, c } = w.run;
  const f = boss(w) ?? theMoon(w);
  const share = f ? Math.max(0, f.hp / f.max) : 0;
  if (part === STEP.wheel) return 0.66 + 0.34 * share;
  if (part === STEP.halves) return 0.33 + 0.33 * (1 - c / cracks(w));
  if (part === STEP.pot) return 0.33 * share;
  return part === STEP.last ? ENDS.street : share;
}
/** Nobody is counting while something changes. */
export const showsBar = (w: World): boolean => FIGHTS.includes(w.run.part) || w.run.part === STEP.last;

export const bump = (w: World, f: Foe, damage: number, half: number, high: number, dir = f.face): void =>
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - f.x) > half + 7 || h.y < f.y - high || h.y - heroHigh(w, h) > f.y) return;
    if (hurtHero(w, i, damage / (1 + (w.crew - 1) * 0.08), dir, false, f.kind)) w.emit('rollhit', h.x, h.y - 20, i);
  });
