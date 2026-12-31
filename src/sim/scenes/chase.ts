import { FLOOR } from '../rooms';
import { FOE, MODE } from '../state';
import type { World } from '../world';
import { EXIT, LAST, WRONG } from './booth';
import { ROOF, ROOF_AT } from './escapeMap';
import { lead } from './kit';
import { MOVES } from './blue/plan';
import { BECOMES, halfAt, OLD, OVER, potUp, SPLITS } from './changes';
import { LONG, POT, STEP } from './finale';
import { deckOf, HOME, right } from './convoy';
import { flaunts, whispers } from './tales';

/** Where the Stink is and what it is doing. `held` is only the bowl, shining inside something bigger that somebody else draws. */
export interface Sighting {
  x: number;
  y: number;
  look: 'fly' | 'hurt' | 'tired' | 'held' | 'belly';
  face: number;
}

const see = (look: Sighting['look'], x: number, y: number, face = 1): Sighting => ({ look, x, y, face });
/** Slow at first, then gone. */
const rush = (from: number, to: number, t: number, long: number): number => from + (to - from) * Math.min(1, t / long) ** 2;
const bob = (w: World, high = 5): number => Math.sin(w.run.tick * 0.09) * high;

/** The big face goes up through the roof, and this long after that the rest of it comes down through the same hole. */
const DROPS = { after: 30, long: 34 } as const;
/** How often it looks in, for how long, and where the hole is. */
const PEEK = { every: 480, long: 150, x: 470 } as const;

function booth(w: World): Sighting | null {
  const { part, partT } = w.run;
  const out = partT - WRONG.gone - DROPS.after;
  if (part === 1 && out > 0) {
    const down = Math.max(0, 1 - out / DROPS.long) ** 2 * 190;
    return see('fly', rush(320, EXIT, out - DROPS.long, 90), 118 + bob(w) - down + Math.max(0, out - DROPS.long) * 0.6);
  }
  // dinner glows in the dark of the kitchen door while the crew has other things to do
  // now and then it looks in through the hole in the ceiling, with your dinner, to see how you are doing
  const peek = part === 2 ? (partT + PEEK.every / 2) % PEEK.every : PEEK.long;
  if (peek < PEEK.long)
    return see('fly', PEEK.x, -40 + Math.sin((peek / PEEK.long) * Math.PI) ** 0.6 * 146 + bob(w, 3), peek < PEEK.long / 2 ? -1 : 1);
  if (part === 2 || (part === 3 && partT < LAST.go)) return see('held', EXIT, FLOOR - 42 + bob(w, 3));
  return null;
}

/** One rush through the kitchen at the start, one through the last door, and it waits behind the machine in between. */
function kitchen(w: World): Sighting | null {
  const { part, t, partT, c } = w.run;
  if (part === 0 && t < 110) return see('fly', rush(210, 900, t - 26, 80), 128 + bob(w));
  if (part === 1 && partT < 90) return see('fly', rush(lead(w) + 130, lead(w) + 900, partT - 14, 70), 120 + bob(w));
  if (part === 2) return see('held', w.room.width - 40, FLOOR - 42 + bob(w, 3) - (c === 2 ? partT % 3 : 0));
  return null;
}

/** It carries the bowl on its forehead, so it shines out of the soup all the way up. On the roof it sweeps past and away. */
export const FOREHEAD = -44;
export const faceAt = (w: World): { x: number; y: number } => {
  const near = Math.min(...w.heroes.filter((h) => h.on).map((h) => w.run.a - h.y));
  return { x: 245 + Math.sin(w.run.tick * 0.013) * 130, y: w.run.a + (w.run.part < 3 ? 32 - Math.max(0, 60 - near * 0.4) : 66) };
};
const SWEEP = 110;
function escape(w: World): Sighting | null {
  const { part, partT, c } = w.run;
  if (part < 3) {
    const f = faceAt(w);
    return see('held', f.x, f.y + FOREHEAD);
  }
  const from = ROOF_AT.x - 60;
  if (!c || partT < SWEEP) return see('fly', rush(from, 900, partT - 8, SWEEP), ROOF - 40 - partT * 0.7);
  return null;
}

/** Ahead of the crew, over the roofs, and never out of the picture for long. Noise hurts. */
const RINGS = 70;
function rooftops(w: World): Sighting | null {
  const { part, partT } = w.run;
  const hit = part < 2 && w.foes.some((f) => f.kind === FOE.lever && f.mode === MODE.dying && f.t < RINGS);
  const x = Math.min(part < 2 ? 1480 : 2330, lead(w) + 170 + Math.sin(w.run.tick * 0.011) * 60);
  // she gets the whole roof to herself, and the Stink goes down onto whatever drives by
  if (part >= 3) {
    // up and away while she lands, back to tell her a lie, and once more when it is over
    if (part === 3 && partT < 70) return see('hurt', 2150 + partT * 5, 80 - partT * 2.4);
    const s = whispers(w) ?? flaunts(w);
    return s && see('fly', s.x, s.y + bob(w), s.face);
  }
  return see(
    hit ? 'hurt' : 'fly',
    x + (hit ? Math.sin(w.run.tick * 0.9) * 3 : 0),
    74 + bob(w, 8),
    Math.sign(Math.cos(w.run.tick * 0.011)) || 1,
  );
}

/** Always just ahead of the crew. On the truck it runs out of road, and holds on to the roof of the cab. */
function convoy(w: World): Sighting {
  const { part, partT } = w.run;
  const u = part > 2 ? 1 : part === 2 ? Math.min(1, partT / 200) : 0;
  const z = deckOf(w);
  const [x, y] = [HOME + 56 + bob(w, 14), 72 + bob(w, 6)];
  return see(part > 2 ? 'hurt' : 'fly', x + (right(z) + 40 - x) * u, y + (z.y - 60 - y) * u);
}

/** Into the wheel, and from then on the bowl shines out of whatever it is at the moment. */
function finale(w: World): Sighting | null {
  const { part, partT: t } = w.run;
  if (part === STEP.becomes) {
    const u = Math.min(1, t / BECOMES.pour);
    return t < BECOMES.pour ? see('fly', 330 + (OLD - 330) * u, 116 - Math.sin(u * Math.PI) * 40 + 10 * u) : null;
  }
  // it holds on to dinner in there, and it has seen the moon
  if (part === STEP.rises) return t < MOVES.goes ? see('held', POT + (t % 4 < 2 ? 1 : -1), FLOOR - 84) : null;
  if (part === STEP.over) return t > OVER.glow && t <= LONG.over ? see('held', POT, FLOOR - 84 + potUp(part, t)) : null;
  if (part > STEP.over) return null;
  const whole = part === STEP.splits && t >= SPLITS.fall ? w.foes.find((o) => o.kind === FOE.cheese) : undefined;
  if (whole) {
    const at = halfAt(t, whole, 1);
    return see('belly', at.x + (t > SPLITS.off ? 6 : -6), at.y - 7);
  }
  const f = w.foes
    .filter((o) => (o.kind === FOE.cheese || o.kind === FOE.halfCheese) && o.mode !== MODE.dying)
    .sort((a, b) => b.tag - a.tag)[0];
  return f
    ? see('belly', f.x + (f.kind === FOE.cheese ? 0 : f.face * 6), f.y - (f.kind === FOE.cheese ? 8 : 7), f.face)
    : part === STEP.melts
      ? see('held', POT, FLOOR - 70)
      : null;
}

/** What the villain does right now. Null for the short moments nobody could see it anyway. */
export function theStink(w: World): Sighting | null {
  switch (w.room.scene) {
    case 1:
      return booth(w);
    case 2:
      return kitchen(w);
    case 3:
      return escape(w);
    case 4:
      return rooftops(w);
    case 5:
      return convoy(w);
    case 6: {
      const s = whispers(w) ?? flaunts(w);
      if (s) return see('fly', s.x, s.y + bob(w), s.face);
      return see(w.run.d ? 'hurt' : 'fly', 1210 + bob(w, 20), 40 + bob(w), -1);
    }
    case 7:
      // far too tired to hide. It limps past while everybody sits
      return see('tired', 800 - w.run.t * 0.3, 128, -1);
    case 8:
      return finale(w);
    default:
      return null;
  }
}
