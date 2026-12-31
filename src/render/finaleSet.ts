import { FLOOR } from '../sim/rooms';
import { LOOKS, PIECES, piecesOf, TOP } from '../sim/scenes/ascent';
import { BECOMES, bowlAt, CATCH, MELTS, OLD, OVER, SPLITS, halfAt, potUp } from '../sim/scenes/changes';
import { DOWN, LONG, POT, STEP, SUMMIT } from '../sim/scenes/finale';
import { HELP, LANDS } from '../sim/scenes/friends';
import { BELL, HOVER, RING_OF, theMoon } from '../sim/scenes/moon';
import { things, zonesOf } from '../sim/scenes/kit';
import { FOE, ZONE } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import type { Light } from './pipeline';

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
const ease = (u: number): number => u * u * (3 - 2 * u);

/** Behind everybody. Every change is a handful of drawings and a number that says how far it is. */
export function finaleSet(w: World, put: Put, clip: ClipOf): void {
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
  if (part === STEP.sky || part === STEP.falls || (part === STEP.over && t > OVER.name)) {
    // a post with a bell on it, or a post waiting for one. It comes down out of the dark, and the moon knocks it out of the picture
    const drop =
      part === STEP.over
        ? (1 - ease(share(t, OVER.name, LONG.over - 24))) * -300
        : part === STEP.falls
          ? Math.max(0, t - 54) ** 2 * 0.3
          : 0;
    put('ringpost', still('ringpost', 'back'), BELL.x, 180 + drop);
    const bell = things(w, FOE.lever).find((f) => f.tag === BELL.tag);
    if (bell || part === STEP.over || (part === STEP.falls && w.run.a))
      put('bell', frameAt(clip('bell', 'loop'), tick), BELL.x, BELL.y + 8 + drop, { flash: !!bell && bell.flash > 0 });
  }
  if (part === STEP.sky || (part === STEP.falls && t < 54)) {
    for (const x of [w.run.b, w.run.c]) if (x) for (const s of [-1, 1]) put('torn', still('torn', 'end'), x + s * 21, 122, { face: -s });
  }
  // it comes down out of a sky that has just gone dark, eyes shut
  if (part === STEP.over && t > OVER.rise) {
    const y = -20 + (HOVER + 20) * ease(share(t, OVER.rise, OVER.eyes));
    put('moon', frameAt(clip('moon', t < OVER.eyes ? 'sleep' : 'idle'), tick), POT, y);
  }
  // behind everybody, or nobody sees the crew for a whole truck
  if (part === STEP.street && w.run.b && w.run.a === HELP.cook) put('truck', frameAt(clip('truck', 'go'), tick), cookAt(w.run.b), 158);
  if (part === STEP.breath)
    for (let n = 0; n < 5; n++) floater(put, still, n, PIECES[n]![1] + (1 - ease(share(t, 40 + n * 12, LONG.breath))) * 300);
  if (part === STEP.climb || part === STEP.last) {
    const cracked = part === STEP.last;
    put('giantmoon', frameAt(clip('giantmoon', cracked ? 'cracked' : 'loop'), tick), TOP.x, SUMMIT + 26 + Math.sin(tick * 0.03) * 3);
    breathing(tick, put, clip);
    for (const z of piecesOf(w)) {
      if (z.hp >= PIECES.length) put('summit', 0, z.x, z.y);
      else put('floaters', still('floaters', `p${PIECES[z.hp]?.[3] ?? LOOKS.van}`), z.x, z.y);
    }
  }
  if (part === STEP.dinner) {
    if (t < DOWN.camera) breaking(w, put, clip, still);
    const y = bowlAt(t) + (t > CATCH ? Math.sin(t * 0.1) * 2 : 0);
    if (t >= DOWN.lands) put('soup', frameAt(clip('soup', 'loop'), tick), POT, y);
    for (let i = 0; i < 26; i++) {
      // it rains fondue, and then it stops
      const u = t * (2.4 + (i % 5) * 0.4) + i * 71;
      if (t > DOWN.lands && (t < 300 || u % 300 > 150))
        if (t < 390) put('cheesedrop', frameAt(clip('cheesedrop', 'loop'), t + i), POT - 300 + ((i * 97) % 600), (u % 300) - 30);
    }
  }
}

type Still = (sheet: string, name: string, n?: number) => number;
const floater = (put: Put, still: Still, n: number, y: number, alpha = 1): void =>
  put('floaters', still('floaters', `p${PIECES[n]![3]}`), PIECES[n]![0], y, { alpha });

/** The last of it: the moon cracks and rains down, the roof goes, and every piece of the street falls home beside the crew. */
function breaking(w: World, put: Put, clip: ClipOf, still: Still): void {
  const { partT: t, tick } = w.run;
  const fall = Math.max(0, t - DOWN.breaks) ** 2 * 0.12;
  const alpha = 1 - share(t, DOWN.breaks + 6, DOWN.lands - 6);
  if (alpha <= 0) return;
  const shakes = t < DOWN.breaks ? Math.round(Math.sin(t * 1.7) * 3) : 0;
  put('giantmoon', frameAt(clip('giantmoon', 'cracked'), tick), TOP.x + shakes, SUMMIT + 26 - fall, {
    alpha: 1 - share(t, DOWN.breaks - 8, DOWN.breaks + 26),
  });
  put('summit', 0, TOP.x, TOP.y + fall, { alpha });
  PIECES.forEach((_, n) => floater(put, still, n, PIECES[n]![1] + fall, alpha));
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4;
    const far = 20 + share(t, 14, DOWN.lands) * (120 + (i % 5) * 50);
    put(
      'cheesedrop',
      frameAt(clip('cheesedrop', 'loop'), t + i),
      TOP.x + Math.cos(a) * far,
      SUMMIT - 70 + Math.sin(a) * far * 0.6 + fall * 1.4,
      { alpha },
    );
  }
}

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
  for (const z of zonesOf(w, ZONE.hazard, RING_OF))
    put('cheesering', frameAt(clip('cheesering', 'loop'), z.t), z.x, z.y + 1, { face: Math.sign(z.hp) || 1 });
  if (part === STEP.melts && t >= MELTS.crash && t < MELTS.crash + 40)
    for (let i = 0; i < 9; i++)
      put(
        'cheesedrop',
        0,
        POT + (i - 4) * (6 + (t - MELTS.crash)) * 0.9,
        FLOOR - 80 - Math.sin(((t - MELTS.crash) / 40) * Math.PI) * (30 + (i % 3) * 16),
      );
  if (part === STEP.sky) shadow(w, put, clip);
  if (part === STEP.street && w.run.b) visit(w, put, clip);
  if (part === STEP.last && w.crew < 2) others(w, put, clip);
  const leaves = part === STEP.dinner && t < DOWN.lands;
  if (part !== STEP.climb && part !== STEP.last && !leaves) return;
  // nothing left to hold on to: the Stink sinks away first
  const a = leaves ? TOP.y + 74 + t * t * 0.16 : w.run.a;
  if (a > bottom + 140) return;
  const near = Math.min(...w.heroes.filter((h) => h.on).map((h) => a - h.y));
  put('stinkface', frameAt(clip('stinkface', near < 90 ? 'roar' : 'calm'), tick), TOP.x + Math.sin(tick * 0.013) * 120, a + 34);
  for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32) {
    put('goo', frameAt(clip('goo', 'edge'), tick), x, a + 6);
    for (let y = a + 24; y < bottom + 32; y += 32)
      if (y > bottom - 420) put('goofill', frameAt(clip('goofill', 'loop'), tick), x, y, { alpha: y < a + 60 ? 0.8 : 1 });
  }
}

/** Before it drops, a ring on the roof says where. */
function shadow(w: World, put: Put, clip: ClipOf): void {
  const f = theMoon(w);
  if (f?.mode === 8) put('target', clip('target', 'close').frames[Math.min(4, Math.floor(f.t / 14))] ?? 0, f.x, 121);
}

/** Nobody does this alone, not even alone: the other three, faint, right beside you. */
function others(w: World, put: Put, clip: ClipOf): void {
  const me = w.heroes.find((h) => h.on);
  if (!me) return;
  const names = ['jarl', 'spider', 'ink', 'coach'].filter((_, n) => n !== me.kind);
  names.forEach((name, n) =>
    put(name, frameAt(clip(name, 'idle'), w.run.tick + n * 9), me.x + [-34, 34, -68][n]!, me.y, {
      face: 1,
      alpha: 0.42 + Math.sin(w.run.tick * 0.06 + n) * 0.08,
      rim: [0xff7a2f, 0xff3b4e, 0xa066ff, 0x3bd671][['jarl', 'spider', 'ink', 'coach'].indexOf(name)],
    }),
  );
}

/** The noodle truck pulls up, and backs off again. */
const cookAt = (b: number): number => -160 + 330 * ease(share(b, 0, 60)) - share(b, LANDS[0] + 60, 210) ** 2 * 420;

/** The cook drives by and throws dinner, the Champ comes off the top rope, and the dog had a bath coming. */
function visit(w: World, put: Put, clip: ClipOf): void {
  const { a, b, tick } = w.run;
  const f = theMoon(w);
  const land = LANDS[a - 1] ?? 90;
  const to = f?.x ?? POT;
  const away = share(b, land + 60, 210);
  if (a === HELP.cook) {
    const x = cookAt(b);
    if (b > 62 && b <= land) {
      const u = share(b, 62, land);
      put('hugebowl', frameAt(clip('hugebowl', 'loop'), 0), x + 60 + (to - x - 60) * u, 150 - Math.sin(u * Math.PI) * 70);
    }
  } else if (a === HELP.champ) {
    const u = share(b, 20, land);
    const from = to < 380 ? 820 : -60;
    if (b <= land)
      put('champ', frameAt(clip('champ', 'slam'), tick), from + (to - from) * u, FLOOR - 118 * u - Math.sin(u * Math.PI) * 110, {
        face: Math.sign(to - from),
      });
    else
      put('champ', frameAt(clip('champ', away ? 'walk' : 'clean'), tick), to - Math.sign(to - from) * (74 + away * 480), FLOOR, {
        face: away ? -Math.sign(to - from) : Math.sign(to - from),
      });
  } else {
    const side = to < 380 ? 1 : -1;
    const x = to + side * (86 + 420 * (1 - ease(share(b, 0, 60))) + away * away * 480);
    put('dog', frameAt(clip('dog', b < 60 || away ? 'run' : b < land + 16 ? 'act' : 'sit'), tick), x, FLOOR, { face: away ? side : -side });
    if (b > 62 && b < land + 20)
      for (let i = 0; i < 10; i++)
        put('fx', clip('fx', 'spark').frames[0] ?? 0, x - side * ((b * 5 + i * 13) % 90), FLOOR - 20 - ((i * 17) % 60), { tint: 0x9be8ff });
  }
}

type Box = (x: number, y: number, wide: number, high: number, color: number, alpha: number) => void;
/** Above the roofs there is only night, and it gets darker the higher you go. */
export function finaleSky(w: World, box: Box, left: number, top: number, width: number): void {
  if (
    w.run.part !== STEP.climb &&
    w.run.part !== STEP.last &&
    w.run.part !== STEP.breath &&
    !(w.run.part === STEP.dinner && w.run.partT < DOWN.camera)
  )
    return;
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
  if (part === STEP.falls) return theMoon(w)?.x ?? POT;
  return part === STEP.melts || part === STEP.over || part === STEP.breath || part >= STEP.climb ? POT : null;
}

export function finaleDark(w: World): number {
  const { part, partT: t } = w.run;
  if (part === STEP.over && t > OVER.dark) return t < OVER.eyes ? 0.62 : 0.62 - 0.36 * share(t, OVER.eyes, OVER.eyes + 40);
  if (part === STEP.becomes) return 0.2;
  return part === STEP.dinner ? 0.2 * (1 - share(t, DOWN.breaks, DOWN.lands)) : part >= STEP.sky ? 0.2 : 0;
}

const GOLD = [1, 0.76, 0.3] as const;
const COLD = [0.55, 0.75, 1] as const;
export function finaleLights(w: World, left: number, top: number): Light[] {
  const { part, partT: t } = w.run;
  const f = theMoon(w);
  const at = (x: number, y: number, radius: number, power: number, color: readonly [number, number, number]): Light => ({
    x: x - left,
    y: y - top,
    radius,
    power,
    color,
  });
  if (part === STEP.dinner && t < DOWN.lands) return [at(TOP.x, SUMMIT - 100, 230, 0.7 * (1 - share(t, DOWN.breaks, DOWN.lands)), COLD)];
  if (part === STEP.dinner) return [at(POT, bowlAt(t), 190, 0.95, GOLD), at(210, 190, 110, 0.4 * share(t, CATCH, CATCH + 60), GOLD)];
  if (part === STEP.climb || part === STEP.last) return [at(TOP.x, SUMMIT - 100, 230, 0.7, COLD)];
  if (f) return [at(f.x, f.y - 60, 190, 0.6, COLD)];
  if (part === STEP.over && t > OVER.eyes) return [at(POT, HOVER - 60, 190, 0.6, COLD)];
  if (part === STEP.splits) return [at(POT, FLOOR - 76, 100, 0.6 * share(t, SPLITS.lands, LONG.splits), GOLD)];
  if (part >= STEP.halves && part <= STEP.over)
    return [at(POT, FLOOR - 76 + potUp(part, t), part === STEP.over && t > OVER.glow ? 170 : 100, 0.6, GOLD)];
  return [];
}
