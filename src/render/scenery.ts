import { RUSH } from '../sim/scenes/rooms';
import { FLOOR } from '../sim/rooms';
import { BOOTH_DOORS, BOOTH_GUESTS, BOWL_UP, COVER, EXIT, LAST, POT, WRONG } from '../sim/scenes/booth';
import { rattling, type Exit, type Party } from '../sim/scenes/doors';
import { hatchOf, HOT, KITCHEN_DOORS, PREP } from '../sim/scenes/kitchen';
import { FOE, MODE, ZONE, type Foe } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { upAgain, bowlLeaves, theCook } from './storyBits';
import { shelves } from './washRoom';

/** Shut, rattling, or open for a moment. */
export function drawDoor(w: World, put: Put, clip: ClipOf, d: Exit, rattles: boolean, rest: 'shut' | 'broken' | 'whole' = 'shut'): void {
  const up = d.up ?? 10;
  const open = w.foes.some((f) => f.t < 20 && !f.grounded && Math.abs(f.x - d.x) < 34 && Math.abs(f.y - (d.y - up)) < 46);
  const sheet = d.look === 'bin' ? 'bin' : 'doors';
  const name = open ? 'open' : rattles ? 'peek' : rest;
  put(sheet, frameAt(clip(sheet, sheet === 'bin' ? name : `${d.look}-${name}`), w.run.tick), d.x, d.y);
}

const all = (w: World, put: Put, clip: ClipOf, doors: readonly Exit[], guests: readonly Party[] | null) => {
  const now = guests ? rattling(w, guests, doors) : [];
  doors.forEach((d, i) => drawDoor(w, put, clip, d, now.includes(i)));
};

/** The shop: benches, the pot, four lanterns, and windows that do not survive the first minute. */
export function boothSet(w: World, put: Put, clip: ClipOf): void {
  const { part, partT } = w.run;
  const wrecked = part > 1 || (part === 1 && partT >= WRONG.burst);
  const now = part === 2 ? rattling(w, BOOTH_GUESTS, BOOTH_DOORS) : [];
  BOOTH_DOORS.forEach((d, i) => {
    const rest = d.look === 'window' && wrecked ? 'broken' : d.look === 'hole' && !wrecked ? 'whole' : 'shut';
    drawDoor(w, put, clip, d, now.includes(i), rest);
  });
  const sucked = part === 3 && partT > LAST.suck;
  put('way', frameAt(clip('way', part === 3 && sucked ? 'loop' : 'dark'), w.run.tick), EXIT, FLOOR);
  for (const [x, face] of [[146, 1], [414, -1]] as const) put('bench', 0, x, FLOOR, { face }); // prettier-ignore
  const pot = part > 1 || (part === 1 && partT > WRONG.gone) ? 'empty' : part === 1 || partT > 250 ? 'rattle' : 'calm';
  put('stove', frameAt(clip('stove', pot), w.run.tick), POT, FLOOR);
  theCook(w, put, clip);
}

export function kitchenSet(w: World, put: Put, clip: ClipOf): void {
  const { part } = w.run;
  shelves(w, put, clip);
  all(w, put, clip, KITCHEN_DOORS, part === 0 ? PREP : part === 1 ? HOT : null);
  const hatch = hatchOf(w);
  const d = KITCHEN_DOORS.find((o) => o.look === 'hatch');
  if (hatch && d)
    put('doors', frameAt(clip('doors', `hatch-${hatch}`), w.run.tick), d.x, d.y, {
      rim: hatch === 'peek' ? (w.run.tick % 10 < 5 ? 0xff2a3c : 0xff8a6a) : undefined,
    });
  if (part === 2) put('way', frameAt(clip('way', w.run.c === 2 ? 'loop' : 'dark'), w.run.tick), w.room.width - 40, FLOOR);
}

const TOPPINGS = 3;
/** Things that can be hit. They all look like it. */
export function gear(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  for (const z of w.zones) {
    if (z.kind === ZONE.wall && z.owner === COVER)
      put('flipped', clip('flipped', `worn${Math.min(3, Math.floor((1 - z.hp / 120) * 4))}`).frames[0] ?? 0, z.x, z.y);
    if (z.kind === ZONE.spring && z.owner === 0)
      put('awning', frameAt(clip('awning', pressed(w, z.x, z.y) ? 'press' : 'idle'), t), z.x, z.y);
    if (z.kind === ZONE.fan) {
      for (let i = 0; i < 6; i++) {
        const u = (t * 2 + i * 29) % Math.max(20, z.h - 14);
        put('gust', frameAt(clip('gust', 'loop'), t + i * 5), z.x - z.w / 2 + 5 + ((i * 13) % (z.w - 10)), z.y - 8 - u, { alpha: 0.8 });
      }
      put('aircon', frameAt(clip('aircon', 'loop'), t), z.x, z.y);
    }
  }
  // on the roof they are drawn in `rushSet.ts`
  for (const f of w.foes) if (f.kind > FOE.lever && !(w.room.scene === RUSH && f.kind === FOE.lantern)) thing(w, f, put, clip, t);
}

const pressed = (w: World, x: number, y: number): boolean => w.heroes.some((h) => h.on && h.vy < -6 && Math.abs(h.x - x) < 40 && y - h.y < 60 && y > h.y); // prettier-ignore

function thing(w: World, f: Foe, put: Put, clip: ClipOf, t: number): void {
  if (f.mode === MODE.dying && f.t % 4 < 2) return;
  const flash = f.flash > 0;
  // something worth hitting glints now and then
  const glint = (t + f.id * 40) % 150;
  const shine = glint < 14 ? 0xfff3b8 : undefined;
  if (f.kind === FOE.pot) {
    if (f.rest) put('potfly', frameAt(clip('potfly', 'spin'), f.rest), f.x, f.y);
    else put('pot', 0, f.x, f.y, { flash, rim: shine });
  } else if (f.kind === FOE.lantern) {
    const off = w.run.part === 1 && w.run.partT % 17 < 9;
    put('lantern', frameAt(clip('lantern', off ? 'off' : 'on'), t + f.id * 9), f.x, f.y, { flash, rim: shine });
  } else if (f.kind === FOE.topping)
    put('topping', frameAt(clip('topping', `run${f.tag % TOPPINGS}`), t + f.tag), f.x, f.y, { face: f.face });
}

/** Calm, a deep happy sniff, four people staring back, and then what it came for. */
const mood = (t: number): string =>
  t < WRONG.sniff ? 'calm' : t < WRONG.sees ? 'sniff' : t < WRONG.grabs - 4 ? 'stare' : t < WRONG.gone + 4 ? 'roar' : 'calm';
const leans = (t: number): number =>
  18 * Math.max(0, Math.min(1, (t - WRONG.sniff) / 24)) - 10 * Math.max(0, Math.min(1, (t - WRONG.sees) / 5));

/** The green wall that comes down through the roof, and for one second it looks at you. */
export function boothStink(w: World, put: Put, clip: ClipOf, left: number, width: number): void {
  const { part, partT } = w.run;
  if (part !== 1 && part !== 3) return;
  const t = w.run.tick;
  // down fast, hangs there, and back up through the hole; at the end it leaves through the kitchen door
  const depth =
    part === 1
      ? partT < WRONG.wall ? 0 : partT < WRONG.gone ? Math.min(118, (partT - WRONG.wall) * 3) : Math.max(0, 118 - (partT - WRONG.gone) * 4)
      : 0; // prettier-ignore
  if (depth > 0) {
    for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32) {
      // a few of them reach down out of it, not all the same length
      if ((x / 32) % 3 === 0)
        put('stinkhang', frameAt(clip('stinkhang', 'reach'), t + x), x + 16, depth - 72 + Math.sin(t * 0.08 + x) * 14);
    }
    for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32) {
      for (let y = depth - 32; y > -32; y -= 32) put('goofill', frameAt(clip('goofill', 'loop'), t), x, y);
      put('goohang', frameAt(clip('goohang', 'edge'), t), x, depth);
    }
    // got it: the mouth shuts, and up it goes with the bowl, the way it came
    if (partT >= WRONG.face - 6)
      put(
        'stinkface',
        frameAt(clip('stinkface', mood(partT)), t),
        left + width / 2,
        Math.min(96, 20 + (partT - WRONG.face + 6) * 7) + leans(partT) - upAgain(partT),
      );
    // the smell goes up to it, all by itself
    if (partT > WRONG.sniff && partT < WRONG.sees)
      for (let i = 0; i < 9; i++) {
        const u = ((partT * 1.6 + i * 23) % 100) / 100;
        const x = BOWL_UP.from + (left + width / 2 - BOWL_UP.from) * u + Math.sin(u * 9 + i) * 10;
        put('fx', frameAt(clip('fx', 'dust'), i * 5), x, FLOOR - 30 - u * 74, { tint: 0xffd36e, alpha: 0.9 });
      }
  }
  bowlLeaves(w, put, clip);
  if (part === 3 && partT > LAST.suck && partT < LAST.go) {
    // everything green in the room goes through one door
    for (let i = 0; i < 12; i++) {
      const u = ((partT * 3 + i * 37) % 110) / 110;
      const x = left + (EXIT - left) * u * u + i * 4;
      put('fx', frameAt(clip('fx', 'dust'), i * 5), x, 120 + Math.sin(i * 2.4) * 60 * (1 - u) + 60 * u, { tint: 0xb7e04a });
    }
  }
}
