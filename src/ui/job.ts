import { taleOf } from '../sim/scenes/tales';
import { riding, theHorn } from '../sim/scenes/bikers';
import { RING } from '../sim/scenes/champ';
import { OUT, sitting, STEPS } from '../sim/scenes/stoop';
import { stuckIn, TRICK } from '../sim/enemies/washer';
import { ROOF_AT, ROOF, FLOORS, floorY, GRATES } from '../sim/scenes/escapeMap';
import { STEP } from '../sim/scenes/finale';
import { isHot, isUp, woksOf } from '../sim/scenes/blue/beam';
import { boyzOf } from '../sim/scenes/blue/boyz';
import { redFloor } from '../sim/scenes/blue/claps';
import { eyesOf, isGold } from '../sim/scenes/blue/eyes';
import { isGoldNow, nowOf } from '../sim/scenes/blue/now';
import { gunsOf } from '../sim/scenes/blue/guns';
import { clampsOf, isOpen } from '../sim/scenes/blue/inside';
import { BEAM, RUN, SLAM } from '../sim/scenes/blue/plan';
import { crumbles, skyOf, stuck } from '../sim/scenes/blue/weapons';
import { cracks } from '../sim/scenes/halves';
import { ARENA } from '../sim/scenes/rooms';
import { buttonsOf, HOT, PREP } from '../sim/scenes/kitchen';
import { BELLS, ROOFS_PART } from '../sim/scenes/rooftops';
import { BOOTH_GUESTS, EXIT } from '../sim/scenes/booth';
import { fighters, things, up, zonesOf } from '../sim/scenes/kit';
import { FLOOR } from '../sim/rooms';
import { ACT, FOE, MODE, PHASE, PICKUP, ZONE } from '../sim/state';
import type { World } from '../sim/world';

export interface Spot {
  x: number;
  y: number;
}
/** What to do right now: a few words, how much of it is done, and where the next one is. */
export interface Job {
  text: string;
  done?: number;
  all?: number;
  goals?: readonly Spot[];
}

const at = (f: Spot): Spot => ({ x: f.x, y: f.y - 20 });
const left = (w: World, kind: number): Spot[] => things(w, kind).map(at);
const go = (text: string, x: number, y = FLOOR): Job => ({ text, goals: [{ x, y: y - 24 }] });

/** Groups that are really gone. The one that is still here does not count yet, so a full count means done. */
const beaten = (w: World): number => Math.max(0, w.run.a - (fighters(w).length ? 1 : 0));

const booth = (w: World): Job | null =>
  w.run.part === 2
    ? { text: 'CLEAR THE SHOP', done: beaten(w), all: BOOTH_GUESTS.length }
    : w.run.part === 3
      ? go('OUT THE DOOR', EXIT)
      : null;

const DODGE: Partial<Record<number, string>> = {
  [TRICK.foam]: 'JUMP THE FOAM',
  [TRICK.breath]: 'IT BREATHES IN! DUCK',
  [TRICK.forks]: 'DODGE THE FORKS',
  [TRICK.spin]: 'IT IS LOOSE! DODGE',
};

function kitchen(w: World): Job {
  const { part, a, c } = w.run;
  if (part === 0) return a ? { text: 'CLEAR THE KITCHEN', done: beaten(w), all: PREP.length } : go('GO RIGHT', 260);
  if (part === 1) {
    const buttons = left(w, FOE.lever);
    const all = buttonsOf(w).length;
    if (buttons.length)
      return { text: all > 1 ? 'HIT THE RED BUTTONS' : 'HIT THE RED BUTTON', done: all - buttons.length, all, goals: buttons };
    return { text: 'CLEAR THE KITCHEN', done: beaten(w), all: HOT.length };
  }
  const it = w.foes.find((f) => f.kind === FOE.washer);
  if (c === 1 && it?.mode === MODE.dazed) return { text: 'DOOR OPEN! HIT IT', goals: [at(it)] };
  // the job is always what it does right now
  const now = it && it.mode !== MODE.calm ? DODGE[it.bounces] : undefined;
  if (c === 1 && now) return { text: now };
  if (c === 1 && it) return { text: 'SMASH ITS PLATES BACK', done: stuckIn(it), all: w.tune.washer.chokeAt };
  return c ? go('OUT THE BACK', ARENA.to - 40) : go('GO RIGHT', ARENA.from + 120);
}

function escape(w: World): Job {
  const { part, c } = w.run;
  if (part === 3) return c === 2 ? go('OVER THE WRECK', ROOF_AT.x + ROOF_AT.w - 20, ROOF) : { text: 'LET IT DIVE, THEN HIT IT' };
  const y = Math.min(234, ...up(w).map((h) => h.y));
  const barred = GRATES.find((g) => floorY(g.n) < y && floorY(g.n) > y - 110);
  const near = barred ? things(w, FOE.crate).filter((f) => Math.abs(f.y - floorY(barred.n) - 24) < 3) : [];
  if (barred && near.length === barred.crates.length + (barred.gold ? 1 : 0)) return { text: 'BREAK THE FLOOR', goals: near.map(at) };
  return { text: 'CLIMB', done: Math.max(0, Math.round((182 - y) / 52)), all: FLOORS };
}

function rooftops(w: World): Job | null {
  const { part } = w.run;
  if (part === ROOFS_PART.fight) return { text: 'HIT HER WHEN SHE IS DIZZY', goals: left(w, FOE.lever) };
  if (part === ROOFS_PART.cross) return go('OVER THE SIGN', 1860);
  if (part) return null;
  const bells = left(w, FOE.lever);
  return { text: 'RING THE BELLS', done: BELLS.length - bells.length, all: BELLS.length, goals: bells };
}

function block(w: World): Job | null {
  // they are tall, and the arrow belongs over their heads
  const goals = things(w, FOE.vent).map((f) => ({ x: f.x, y: f.y - 40 }));
  if (goals.length) return { text: 'BREAK THE MACHINES', done: 3 - goals.length, all: 3, goals };
  if (w.run.part === 1) return go('FOLLOW THE LAMPS', RING.from + 60);
  return w.run.part === 2 ? { text: 'GET CLOSE AND KNOCK HIM DIZZY' } : null;
}

function stoop(w: World): Job {
  const sat = w.heroes.filter((h) => h.on && (h.act === ACT.emote || h.act === ACT.feast || sitting(h))).length;
  const bowls = w.pickups.filter((p) => p.kind === PICKUP.topping);
  // three small things, one after the other: take one, sit, and go on when you like
  if (!w.run.picked && bowls.length) return { text: 'PICK A TOPPING', goals: bowls.map((p) => ({ x: p.x, y: p.y - 4 })) };
  if (w.run.b) return go('GO ON WHEN YOU ARE READY', OUT);
  // a count is for company. Alone it said 1/1 and looked finished
  if (w.crew > 1) return { text: 'SIT DOWN TOGETHER', done: sat, all: w.crew, goals: sat ? [] : [{ x: STEPS, y: FLOOR - 24 }] };
  return sat ? { text: 'ENJOY YOUR DINNER' } : { text: 'DUCK TO SIT DOWN', goals: [{ x: STEPS, y: FLOOR - 24 }] };
}

/** Somebody stands in mold that has not turned to dust yet. */
export const moldy = (w: World, all: boolean): boolean =>
  zonesOf(w, ZONE.mold).some(
    (z) =>
      (all || !z.owner) && z.hp !== 9 && !crumbles(z) && w.heroes.some((h) => h.on && Math.abs(h.x - z.x) < z.w / 2 + 2 && h.y > z.y - z.h),
  );

/** What to do about whatever is on its way. */
function siege(w: World): Job {
  const beam = zonesOf(w, ZONE.beam).some((z) => z.t < BEAM.fires);
  const sky = skyOf(w);
  if (sky && sky.t < SLAM.down) return { text: 'GET INTO THE LIGHT' };
  if (stuck(w)) return { text: 'HIT ITS SOFT SIDE' };
  if (zonesOf(w, ZONE.clash).length) return { text: 'MASH SHOOT!' };
  if (eyesOf(w).some(isGold)) return { text: 'IT IS DIZZY! HIT THE EYE' };
  if (moldy(w, false)) return { text: 'CLEAR THE MOLD WITH GAS' };
  if (beam) return { text: 'SMASH WOK OR BELL: BEAM GOES BACK', goals: woksOf(w).filter((f) => !isUp(f) && !isHot(f)).map((f) => ({ x: f.x, y: f.y - 30 })) }; // prettier-ignore
  if (moldy(w, true)) return { text: 'CLEAR THE MOLD WITH GAS' };
  return { text: 'BREAK ITS GUNS', done: 4 - gunsOf(w).length, all: 4 };
}
function stand(w: World): Job | null {
  if (boyzOf(w)) return null;
  const z = nowOf(w);
  if (z) return { text: isGoldNow(z) ? 'SPECIAL! NOW!' : 'SPECIAL WHEN THE RING IS GOLD' };
  const sky = skyOf(w);
  if (sky && sky.t < SLAM.down) return { text: 'GET INTO THE LIGHT' };
  if (redFloor(w).length) return { text: 'OFF THE RED FLOOR!' };
  return { text: 'FILL THE BOWL WITH YOUR SPECIAL', goals: things(w, FOE.blister).map((f) => ({ x: f.x, y: f.y - 26 })) };
}
function strings(w: World): Job {
  if (zonesOf(w, ZONE.clash).length) return { text: 'MASH SHOOT!' };
  const open = clampsOf(w).filter((f) => isOpen(w, f));
  const mold = zonesOf(w, ZONE.mold).some((z) => z.hp === 9);
  const text =
    ['TURN ITS BEAM WITH THE WOK', 'SMASH THE CLAMP', mold ? 'CLEAR THE MOLD WITH GAS' : 'SMASH THE CLAMP', 'RIDE THE CHAMP TO THE TOP'][
      open[0]?.tag ?? 0
    ] ?? '';
  return { text, goals: open.map((f) => ({ x: f.x, y: f.y - 26 })) };
}

function cheese(w: World): Job | null {
  const { part, c } = w.run;
  if (part === STEP.wheel) return { text: 'HIT IT WHILE IT IS DIZZY' };
  if (part === STEP.halves) return { text: 'CRACK BOTH HALVES', done: c, all: cracks(w) };
  if (part === STEP.pot) return { text: 'CUT THE STRINGS', goals: left(w, FOE.string) };
  if (part === STEP.climb) return { text: 'CLIMB!' };
  if (part === STEP.surface) return { text: w.run.partT > RUN.eye + 40 ? 'INTO THE EYE!' : 'RUN! JUMP THE CRATERS' };
  if (part === STEP.last) return w.run.a ? null : { text: 'ALL TOGETHER NOW' };
  if (part === STEP.stand) return stand(w);
  if (part === STEP.siege) return siege(w);
  if (part === STEP.inside || part === STEP.deeper) return strings(w);
  return null;
}

function truck(w: World): Job | null {
  const horn = theHorn(w);
  if (horn) return { text: 'HIT THE HORN', goals: [at(horn)] };
  if (w.run.part === 3 && w.foes.some((f) => f.kind === FOE.hog)) return null;
  if (!riding(w)) return { text: 'DO NOT FALL OFF' };
  return { text: w.foes.some((f) => f.kind === FOE.hog) ? 'BIKERS! RAM HIM' : 'BIKERS! KICK THEM INTO THE SEA' };
}

/** The one line at the top. Null when there is nothing to do but look. */
export function jobOf(w: World): Job | null {
  if (w.run.phase === PHASE.done || w.run.phase === PHASE.over) return null;
  // somebody is telling us why. The job can wait
  if (taleOf(w)) return null;
  const by = [null, booth, kitchen, escape, rooftops, truck, block, stoop, cheese][w.room.scene ?? 0];
  return by?.(w) ?? null;
}
