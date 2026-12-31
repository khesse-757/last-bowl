import { overFliers } from './crumbs';
import { heroHigh } from '../body';
import { hurtHero } from '../combat';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, ZONE, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { ascent, ascentGuide, PIECE, ascentStart, floats, lifted } from './ascent';
import { flip, stepWok } from './blue/beam';
import { blueGuide } from './blue/guide';
import { toll } from './blue/guns';
import { eyeSoak, stepEye } from './blue/eyes';
import { fall, fallStart, leap, leapStart } from './blue/flights';
import { OWN, SLAB } from './blue/plan';
import { clampSoak, inside, insideStart, stringGone } from './blue/inside';
import { lastStart, lastStep } from './blue/last';
import { breath, rises } from './blue/rises';
import { floorWithHole, gunGone, siege, siegeStart } from './blue/siege';
import { stand, standKill, standStart } from './blue/stand';
import { surface, surfaceFloor, surfaceStart } from './blue/surface';
import { hatch } from './blue/weapons';
import { becomes, dinner, LENGTHS, melts, OLD, over, splits } from './changes';
import { DOWN, FIGHTS, STEP, WALLS, watch } from './finale';
import { FLOAT, fondueFloor, fondueGuide, fondueStart, fondueStep, snap, stretch } from './fondue';
import { cracks, halvesGuide, halvesStart, halvesStep, halve } from './halves';
import { checkpoint, finish, might, next, thing, type Goal, type Scene } from './kit';
import { wheel, wheelGuide } from './wheel';

/** More friends, more cheese. */
export const tough = (w: World, hp: number): number => hp * (1 + (might(w) - 1) * 1.1);
export const boss = (w: World): Foe | undefined => w.foes.find((f) => f.kind === FOE.cheese && f.mode !== MODE.dying);

/** Clears the table and sets it for the next course. What the crew looks at stays where it is. */
function begin(w: World, part: number): void {
  // half way through the strings the room stays as it is
  if (part === STEP.deeper && w.run.part === STEP.inside) return deeper(w);
  const keep = part === STEP.splits || part === STEP.melts;
  // whoever plays on stays where he is. Only somebody who lost is put somewhere
  const goesOn = w.run.part === part - 1;
  const { b } = w.run;
  w.foes = w.foes.filter(
    (f) => f.mode === MODE.dying || (keep && f.kind !== FOE.lever && f.kind !== FOE.string) || (part === STEP.breath && f.kind === FOE.wok),
  );
  w.zones = w.zones.filter((z) => (z.kind < ZONE.solid && z.kind !== ZONE.plat) || (goesOn && stays(part, z)));
  w.missiles = [];
  next(w, part);
  if (FIGHTS.includes(part)) checkpoint(w, part);
  if (part === STEP.wheel) Object.assign(thing(w, FOE.cheese, OLD, FLOOR, tough(w, 340)), { mode: MODE.calm, face: -1, rest: 40 });
  else if (part === STEP.halves) halvesStart(w);
  else if (part === STEP.pot) fondueStart(w, !goesOn);
  else if (part === STEP.over) w.run.a = 226;
  else if (part === STEP.siege) siegeStart(w);
  else if (part === STEP.climb) ascentStart(w);
  else if (part === STEP.leap) leapStart(w);
  else if (part === STEP.surface) surfaceStart(w, !goesOn);
  else if (part === STEP.fall) fallStart(w);
  else if (part === STEP.inside) insideStart(w, 0, !goesOn);
  else if (part === STEP.breath) w.run.b = b;
  else if (part === STEP.deeper) insideStart(w, 2);
  else if (part === STEP.stand) standStart(w, !goesOn);
  else if (part === STEP.last) lastStart(w);
}

/** What does not vanish between two parts: what people stand on, and what lies on the street. */
const stays = (part: number, z: Zone): boolean =>
  (part === STEP.fall && z.kind === ZONE.pit) ||
  (z.kind === ZONE.plat &&
    ((part === STEP.pot && z.owner === FLOAT) ||
      (part === STEP.breath && z.owner >= OWN.slab && z.owner <= OWN.hole) ||
      (part === STEP.leap && z.owner === PIECE) ||
      (part === STEP.climb && (z.owner === SLAB.owner || z.owner === OWN.hole))));

/** Two strings are gone. Nobody can take that away, and nothing in the room starts over. */
function deeper(w: World): void {
  checkpoint(w, STEP.deeper);
  w.run.part = STEP.deeper;
}

const CHANGES: Readonly<Record<number, (w: World) => void>> = {
  [STEP.becomes]: becomes,
  [STEP.splits]: splits,
  [STEP.melts]: melts,
  [STEP.over]: over,
  [STEP.rises]: rises,
  [STEP.breath]: breath,
};

/** One creature, five shapes. Fights and changes take turns, and everybody who loses starts again at the last fight. */
export const cheeseFight: Scene = {
  start: (w, part) => begin(w, FIGHTS.includes(part) || part === STEP.last ? part : STEP.becomes),
  step(w) {
    const { run } = w;
    const change = CHANGES[run.part];
    if (run.part === STEP.wheel || run.part === STEP.halves) overFliers(w);
    if (change) {
      change(w);
      if (watch(w, LENGTHS[run.part] ?? 0)) begin(w, run.part + 1);
    } else if (run.part === STEP.dinner) {
      dinner(w);
      if (watch(w, LENGTHS[STEP.dinner] ?? 0, DOWN.lands)) finish(w);
    } else if (run.part === STEP.wheel) {
      for (const h of w.heroes) if (h.on) h.x = Math.max(WALLS.left + 8, Math.min(WALLS.right - 8, h.x));
    } else if (run.part === STEP.halves) halvesStep(w, () => begin(w, STEP.melts));
    else if (run.part === STEP.pot) fondueStep(w);
    else if (run.part === STEP.siege) siege(w, () => begin(w, STEP.breath));
    else if (run.part === STEP.climb) ascent(w, () => begin(w, STEP.leap));
    else if (run.part === STEP.leap) {
      if (leap(w)) begin(w, STEP.surface);
    } else if (run.part === STEP.fall) {
      if (fall(w)) begin(w, STEP.inside);
    } else if (run.part === STEP.surface) surface(w, () => begin(w, STEP.fall));
    else if (run.part === STEP.inside || run.part === STEP.deeper) inside(w, () => begin(w, STEP.stand));
    else if (run.part === STEP.stand) stand(w, () => begin(w, STEP.last));
    else if (run.part === STEP.last) lastStep(w, () => begin(w, STEP.dinner));
  },
  floor: (w, x) =>
    w.run.part === STEP.pot
      ? fondueFloor()
      : w.run.part === STEP.climb || w.run.part === STEP.leap || w.run.part === STEP.fall
        ? 900
        : w.run.part === STEP.siege
          ? floorWithHole(w, x)
          : w.run.part === STEP.surface
            ? surfaceFloor(w, x)
            : FLOOR,
  brain(w, f) {
    if (f.kind === FOE.wok) return (stepWok(f), true);
    if (f.kind === FOE.eye) return (stepEye(w, f), true);
    if (f.kind === FOE.gun || f.kind === FOE.clamp || f.kind === FOE.belly || f.kind === FOE.blister) return true;
    if (f.kind === FOE.string) return (stretch(w, f), true);
    if (f.kind === FOE.halfCheese) return (w.run.part === STEP.halves && halve(w, f), true);
    if (f.kind === FOE.cheese) return (w.run.part === STEP.wheel && wheel(w, f), true);
    return w.run.part === STEP.climb && floats(w, f);
  },
  /** Open is open. In the pot, strings are what hurts. And the moon only minds its own things. */
  soak(w, f, from, who) {
    if (f.kind === FOE.wok) {
      if (from !== 'gas' && from !== 'burn') flip(w, f);
      return 0;
    }
    if (CHANGES[w.run.part]) return 0;
    if (f.kind === FOE.gun) return w.run.part === STEP.surface ? 1 : toll(w, f, from);
    if (f.kind === FOE.clamp) return clampSoak(w, f, from);
    if (f.kind === FOE.eye) return eyeSoak(w, f, from, who);
    if (f.kind !== FOE.cheese) return 1;
    if (w.run.part === STEP.pot) return from === 'snap' ? 1 : 0.22;
    return f.mode === MODE.dazed ? 1.1 : 0.35;
  },
  hatched: hatch,
  killed(w, f, who) {
    if (w.run.part === STEP.stand) return standKill(w, f, who);
    if (f.kind === FOE.string) return snap(w, who);
    if (f.kind === FOE.gun) return w.run.part === STEP.siege ? gunGone(w, f) : w.emit('gunbreak', f.x, f.y - 14, who, 0);
    if (f.kind === FOE.clamp) return stringGone(w, f, () => begin(w, STEP.deeper));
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
  },
  far: (w) => (w.run.part + 0.5) / 19,
  guide(w, i, stood): Goal | null {
    const h = w.heroes[i] as Hero;
    const { part } = w.run;
    if (part === STEP.halves) return halvesGuide(w, i, h);
    if (part === STEP.pot) return fondueGuide(w, i, h);
    if (part === STEP.climb) return ascentGuide(w, i, h, stood);
    if (part >= STEP.siege && part < STEP.dinner) return blueGuide(w, i, h);
    const f = boss(w);
    return part === STEP.wheel && f ? wheelGuide(h, f) : { x: Math.max(70, Math.min(690, h.x)), y: h.y };
  },
};

/** What is left of the old cheese, over all of its shapes. Blue Moon has no bar, it has guns and strings. */
export function bossLeft(w: World): number {
  const { part, c } = w.run;
  const f = boss(w);
  const share = f ? Math.max(0, f.hp / f.max) : 0;
  if (part === STEP.wheel) return 0.66 + 0.34 * share;
  if (part === STEP.halves) return 0.33 + 0.33 * (1 - c / cracks(w));
  return 0.33 * share;
}
/** Nobody is counting while something changes. */
export const showsBar = (w: World): boolean => w.run.part <= STEP.pot && FIGHTS.includes(w.run.part);

export const bump = (w: World, f: Foe, damage: number, half: number, high: number, dir = f.face): void =>
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || Math.abs(h.x - f.x) > half + 7 || h.y < f.y - high || h.y - heroHigh(w, h) > f.y) return;
    if (hurtHero(w, i, damage / (1 + (w.crew - 1) * 0.08), dir, false, f.kind)) w.emit('rollhit', h.x, h.y - 20, i);
  });
