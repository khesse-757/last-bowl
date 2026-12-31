import { flees } from './blue/moves';
import { FLOOR } from '../sim/rooms';
import { PIECES, piecesOf, TOP, turnOf, TURNS, turnsAt } from '../sim/scenes/ascent';
import { BECOMES, CATCH, LITTLE, MELTS, OLD, OVER, SPLITS, bowlAt, halfAt, potUp } from '../sim/scenes/changes';
import { DOWN, LONG, POT, STEP, SUMMIT } from '../sim/scenes/finale';
import { things } from '../sim/scenes/kit';
import { FOE, type Zone } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { blueFront } from './blue/front';
import { blueLights } from './blue/light';
import { PLACES } from '../sim/scenes/blue/last';
import { isBlue, moonNear, street } from './blue/moon';
import { room } from './blue/room';
import { topGround } from './blue/top';
import type { Light } from './pipeline';

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
const ease = (u: number): number => u * u * (3 - 2 * u);

/** Behind everybody. Every change is a handful of drawings and a number that says how far it is. */
export function finaleSet(w: World, put: Put, clip: ClipOf, left: number, width: number): void {
  const { part, partT: t, tick } = w.run;
  const still = (sheet: string, name: string, n = 0): number => clip(sheet, name).frames[n] ?? 0;
  if (part === STEP.becomes) return becoming(w, put, clip, still);
  if ((part >= STEP.halves && part <= STEP.over) || (part === STEP.splits && t >= SPLITS.pot)) {
    const sinks = potUp(part, t);
    const glows = part === STEP.over && t > OVER.glow;
    put('bigpot', frameAt(clip('bigpot', glows ? 'glow' : 'loop'), tick), POT, FLOOR + 1 + sinks, {
      tint: part <= STEP.halves ? 0xa898d0 : undefined,
    });
  }
  if (part === STEP.splits) splitting(w, put, clip, still);
  if (part === STEP.rises || part === STEP.siege || part === STEP.breath) moonNear(w, put, clip);
  flees(w, put, clip);
  if (part === STEP.surface) topGround(w, put, clip, left, width);
  if (part === STEP.inside || part === STEP.deeper || part === STEP.stand || part === STEP.last) room(w, put, clip, left, width);
  street(w, put, clip);
  if (part === STEP.breath)
    for (let n = 0; n < 5; n++) floater(put, still, n, PIECES[n]![1] + (1 - ease(share(t, 40 + n * 12, LONG.breath))) * 300);
  if (part === STEP.climb) {
    moonNear(w, put, clip);
    breathing(tick, put, clip);
    for (const z of piecesOf(w)) {
      if (z.hp >= PIECES.length) put('summit', 0, z.x, z.y);
      else plank(w, z, put, still);
    }
  }
  if (part === STEP.dinner) {
    const y = bowlAt(t) + (t > CATCH ? Math.sin(t * 0.1) * 2 : 0);
    if (t >= DOWN.lands) put('soup', frameAt(clip('soup', 'loop'), tick), POT, y);
    if (t >= DOWN.lands) {
      const pose =
        t < LITTLE.opens
          ? t > LITTLE.opens - 40
            ? 'stirs'
            : 'crumb'
          : t < LITTLE.looks
            ? 'wakes'
            : t < LITTLE.braces
              ? 'looks'
              : 'braces';
      put('little', frameAt(clip('little', pose), t), LITTLE.x, FLOOR);
    }
    for (let i = 0; i < 26; i++) {
      // it rains fondue, and then it stops
      const u = t * (2.4 + (i % 5) * 0.4) + i * 71;
      if (t > DOWN.lands && (t < 300 || u % 300 > 150))
        if (t < 390) put('cheesedrop', frameAt(clip('cheesedrop', 'loop'), t + i), POT - 300 + ((i * 97) % 600), (u % 300) - 30);
    }
  }
}

/** A piece of the street the way it is right now: whole, cut by a beam, shaking, on its edge or upside down. */
function plank(w: World, z: Zone, put: Put, still: Still): void {
  const [, , width, look] = PIECES[z.hp] ?? PIECES[0];
  const over = turnOf(z) - turnsAt(w);
  const left = Math.abs(z.w) / width;
  const turns = over < 6 || over > TURNS.back - 6 ? 'edge' : 'over';
  const whole = turnOf(z) && over > -10 ? 'tilt' : 'p';
  const pose = z.w < 0 ? turns : left > 0.8 ? whole : left > 0.4 ? 'half' : 'rest';
  const shakes = z.w > 0 && over > TURNS.shakes - TURNS.over;
  put('floaters', still('floaters', `${pose}${look}`), z.x + (shakes ? (w.run.tick % 4 < 2 ? 2 : -2) : 0), z.y);
}

type Still = (sheet: string, name: string, n?: number) => number;
const floater = (put: Put, still: Still, n: number, y: number, alpha = 1): void =>
  put('floaters', still('floaters', `p${PIECES[n]![3]}`), PIECES[n]![0], y, { alpha });

/** Head first into a cheese. */
function becoming(w: World, put: Put, clip: ClipOf, still: Still): void {
  const { partT: t, tick } = w.run;
  if (t < BECOMES.eyes) {
    const shakes = t > BECOMES.pour + 40 ? Math.round(Math.sin(t * 1.4) * 1.5) : 0;
    put('bigcheese', still('bigcheese', 'asleep'), OLD + shakes, FLOOR);
  } else if (t < BECOMES.belly)
    put('bigcheese', still('bigcheese', 'wake', t < BECOMES.eyes + 10 ? 0 : t < BECOMES.teeth ? 1 : 2), OLD, FLOOR, { face: -1 });
  else {
    const roars = t > BECOMES.roar;
    put('bigcheese', roars ? frameAt(clip('bigcheese', 'warn'), t) : still('bigcheese', 'wake', 2), OLD, FLOOR, { face: -1 });
    put('belly', frameAt(clip('belly', 'loop'), tick), OLD, FLOOR - 8);
  }
  if (t >= BECOMES.pour && t < BECOMES.eyes - 14)
    put('pour', still('pour', 'go', Math.min(5, Math.floor(share(t, BECOMES.pour, BECOMES.eyes - 14) * 6))), OLD, FLOOR - 8);
}

/** The wall, the crack, the look down, and two opinions about whose fault it was. */
function splitting(w: World, put: Put, clip: ClipOf, still: Still): void {
  const { partT: t } = w.run;
  const [f] = things(w, FOE.cheese);
  if (!f) return;
  if (t < SPLITS.crash) return put('bigcheese', frameAt(clip('bigcheese', 'roll'), t * 2), f.x, FLOOR, { face: f.face });
  if (t < SPLITS.fall) {
    const name = t < SPLITS.crash + 14 ? 'squash' : t < SPLITS.crack ? 'crack1' : t < SPLITS.look ? 'crack2' : 'crack3';
    return put('bigcheese', still('bigcheese', name), f.x, FLOOR, { face: f.face });
  }
  for (const s of [-1, 1]) {
    const shouts = t > SPLITS.blame && t < SPLITS.off && (Math.floor((t - SPLITS.blame) / 40) % 2 ? 1 : -1) === s;
    const at = halfAt(t, f, s);
    put(
      'bighalf',
      shouts ? still('bighalf', 'warn', 2 + (Math.floor(t / 5) % 2)) : still('bighalf', 'idle'),
      at.x,
      at.y - (shouts ? (t % 10) / 3 : 0),
      {
        face: t > SPLITS.off ? 1 : -s,
      },
    );
  }
}

function breathing(t: number, put: Put, clip: ClipOf): void {
  for (let i = 0; i < 16; i++) {
    const u = ((t * 1.6 + i * 41) % 640) / 640;
    put('fx', frameAt(clip('fx', 'dust'), 8), TOP.x + Math.sin(i * 2.4) * 260 * (1 - u * 0.7), 230 - u * 660, {
      alpha: 0.5,
      tint: 0xa8d4ff,
    });
  }
}

/** In front of everybody: the edge of the pot, what rolls along the street, friends at work, and the Stink on its way up. */
export function finaleFront(w: World, put: Put, clip: ClipOf, left: number, width: number, bottom: number): void {
  const { part, partT: t, tick } = w.run;
  if (part === STEP.melts && t >= MELTS.crash && t < MELTS.crash + 40)
    for (let i = 0; i < 9; i++)
      put(
        'cheesedrop',
        0,
        POT + (i - 4) * (6 + (t - MELTS.crash)) * 0.9,
        FLOOR - 80 - Math.sin(((t - MELTS.crash) / 40) * Math.PI) * (30 + (i % 3) * 16),
      );
  if (isBlue(w)) blueFront(w, put, clip);
  if (part === STEP.last && w.crew < 4) others(w, put, clip);
  if (part !== STEP.climb) return;
  const { a } = w.run;
  if (a > bottom + 140) return;
  const near = Math.min(...w.heroes.filter((h) => h.on).map((h) => a - h.y));
  put('stinkface', frameAt(clip('stinkface', near < 90 ? 'roar' : 'calm'), tick), TOP.x + Math.sin(tick * 0.013) * 120, a + 34);
  for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32) {
    put('goo', frameAt(clip('goo', 'edge'), tick), x, a + 6);
    for (let y = a + 24; y < bottom + 32; y += 32)
      if (y > bottom - 420) put('goofill', frameAt(clip('goofill', 'loop'), tick), x, y, { alpha: y < a + 60 ? 0.8 : 1 });
  }
}

/** Nobody does this alone, not even alone: the other three stand there as light, all around the bowl. */
function others(w: World, put: Put, clip: ClipOf): void {
  const here = w.heroes.filter((h) => h.on);
  const names = ['jarl', 'spider', 'ink', 'coach'] as const;
  const missing = names.map((name, kind) => ({ name, kind })).filter(({ kind }) => !here.some((h) => h.kind === kind));
  const comes = share(w.run.partT, 20, 80);
  missing.forEach(({ name, kind }, n) => {
    const x = POT + (PLACES[here.length + n] ?? 0);
    put(name, frameAt(clip(name, 'idle'), w.run.tick + kind * 9), x, (here[0]?.y ?? FLOOR) - Math.sin(w.run.tick * 0.05 + n) * 2, {
      face: x > POT ? -1 : 1,
      alpha: comes * (0.6 + Math.sin(w.run.tick * 0.06 + n) * 0.1),
      rim: comes === 1 ? [0xff7a2f, 0xff3b4e, 0xa066ff, 0x3bd671][kind] : undefined,
    });
  });
}

type Box = (x: number, y: number, wide: number, high: number, color: number, alpha: number) => void;
/** Above the roofs there is only night, and it gets darker the higher you go. */
export function finaleSky(w: World, box: Box, left: number, top: number, width: number): void {
  if (w.run.part !== STEP.climb && w.run.part !== STEP.breath) return;
  const night = [0x0c0a26, 0x100d30, 0x15113a, 0x1a1545, 0x201a50] as const;
  for (let y = Math.floor(top / 30) * 30; y < 30; y += 30) {
    box(left - 4, y, width + 8, 30, night[Math.max(0, Math.min(4, Math.floor((y + 640) / 140)))] ?? night[0], 1);
    for (let i = 0; i < 6; i++)
      box(
        left + ((((i * 137 + y * 7) % width) + width) % width),
        y + ((i * 13) % 28),
        i % 3 ? 1 : 2,
        i % 3 ? 1 : 2,
        i % 2 ? 0xd6cbff : 0x8f7fd0,
        0.9,
      );
  }
}

/** The lights go when the moon goes, and come back for dinner. */
/** What everybody should be looking at, or nothing while people are fighting. */
export function finaleFocus(w: World): number | null {
  const { part } = w.run;
  if (part === STEP.becomes) return OLD - 80;
  if (part === STEP.splits) return things(w, FOE.cheese)[0]?.x ?? OLD;
  return part === STEP.melts ||
    part === STEP.over ||
    part === STEP.rises ||
    part === STEP.breath ||
    part === STEP.climb ||
    part >= STEP.stand
    ? POT
    : null;
}

export function finaleDark(w: World): number {
  const { part, partT: t } = w.run;
  if (part === STEP.rises) return 0.12 + 0.26 * share(t, 40, 180) - 0.3 * share(t, 200, 330);
  if (part === STEP.becomes) return 0.2;
  return part === STEP.siege ? 0.06 : 0;
}

const GOLD = [1, 0.76, 0.3] as const;
const COLD = [0.55, 0.75, 1] as const;
export function finaleLights(w: World, left: number, top: number): Light[] {
  const { part, partT: t } = w.run;
  const at = (x: number, y: number, radius: number, power: number, color: readonly [number, number, number]): Light => ({
    x: x - left,
    y: y - top,
    radius,
    power,
    color,
  });
  if (isBlue(w) && part !== STEP.climb && part !== STEP.breath) return blueLights(w, left, top);
  if (part === STEP.dinner) return [at(POT, bowlAt(t), 190, 0.95, GOLD), at(210, 190, 110, 0.4 * share(t, CATCH, CATCH + 60), GOLD)];
  if (part === STEP.climb) return [at(TOP.x, SUMMIT - 100, 230, 0.7, COLD)];
  if (part === STEP.splits) return [at(POT, FLOOR - 76, 100, 0.6 * share(t, SPLITS.lands, LONG.splits), GOLD)];
  if (part >= STEP.halves && part <= STEP.over)
    return [at(POT, FLOOR - 76 + potUp(part, t), part === STEP.over && t > OVER.glow ? 170 : 100, 0.6, GOLD)];
  return [];
}
