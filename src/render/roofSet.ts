import { FLOOR } from '../sim/rooms';
import { COO, DROP_OF, GAP, HERS, NEST, theCoo } from '../sim/scenes/bigCoo';
import { things, zonesOf } from '../sim/scenes/kit';
import { CHIMNEYS, LAST, PLATE, ROOFS_PART, SIGN, STAIRS } from '../sim/scenes/rooftops';
import { FOE, MODE, ZONE } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** Which drawing of the sign: it stands, it sparks, it tips over, and then it is a bridge. */
function signAt(w: World): number {
  const { part, partT: t } = w.run;
  if (part !== ROOFS_PART.falls) return part ? 5 : 0;
  if (t < SIGN.tips) return 0;
  if (t >= SIGN.lands) return 5;
  // slowly at first, like everything heavy
  const u = ((t - SIGN.tips) / (SIGN.lands - SIGN.tips)) ** 1.6;
  return 1 + Math.min(3, Math.floor(u * 4));
}

/** The roofs: doors and chimneys with somebody in them, a gap, and a sign that is about to be useful. */
export function roofSet(w: World, put: Put, clip: ClipOf): void {
  const { part, partT: t, tick } = w.run;
  for (const x of STAIRS) put('hut', 0, x, FLOOR);
  for (const x of [...CHIMNEYS, LAST[1].x]) put('chimney', 0, x, 100);
  put('hatch', 0, LAST[0].x, FLOOR);
  if (w.crew > 2) put('footplate', clip('footplate', w.run.c > 80 && !part ? 'down' : 'up').frames[0] ?? 0, PLATE.x, PLATE.y);
  put('canyon', 0, GAP.from - 6, 192);
  const n = signAt(w);
  const shakes = part === ROOFS_PART.falls && t > SIGN.spark && t < SIGN.tips ? Math.round(Math.sin(t * 1.9) * 2) : 0;
  put('neonsign', clip('neonsign', `s${n}`).frames[0] ?? 0, GAP.from + 2 + shakes, FLOOR);
  if (shakes && t % 6 < 3) put('fx', clip('fx', 'spark').frames[0] ?? 0, GAP.from + 8, 40 + ((t * 29) % 170));
  // the bell she sleeps next to
  const bell = things(w, FOE.lever).find((f) => f.tag === HERS.tag);
  if (part >= ROOFS_PART.comes || !part || part === ROOFS_PART.cross)
    put(
      'bigbell',
      bell || part < ROOFS_PART.comes ? frameAt(clip('bigbell', 'loop'), bell?.flash ? tick * 3 : 0) : clip('bigbell', 'done').frames[0]!,
      HERS.x,
      HERS.y,
      {
        flash: (bell?.flash ?? 0) > 0,
      },
    );
  // first there is a shadow, and it is a big one
  if (part === ROOFS_PART.comes && t > 50 && t < 116)
    put('target', clip('target', 'close').frames[Math.min(4, Math.floor((t - 50) / 14))] ?? 0, HERS.x + 150, FLOOR);
}

/** What she drops, where she will land, and one word when she comes across. */
export function roofFront(w: World, put: Put, clip: ClipOf): void {
  for (const z of zonesOf(w, ZONE.hazard, DROP_OF)) {
    put('target', clip('target', 'close').frames[Math.min(4, Math.floor(z.t / 12))] ?? 0, z.x, FLOOR);
    put('plop', frameAt(clip('plop', 'fall'), z.t), z.x, z.y);
  }
  const f = theCoo(w);
  if (!f || w.run.part !== ROOFS_PART.fight) return;
  if (f.mode === MODE.warnSlam || f.mode === MODE.slam)
    put('target', clip('target', 'close').frames[Math.min(4, Math.floor(f.t / 13))] ?? 0, f.x, FLOOR);
  if (f.mode === MODE.warn && f.bounces <= COO.high)
    put(
      'warn',
      frameAt(clip('warn', f.bounces === COO.low ? 'jump' : 'duck'), f.t),
      f.x + f.face * 74,
      FLOOR - (f.bounces === COO.low ? 30 : 74),
    );
}

/** Everybody looks at the sign, and then at her. */
export function roofFocus(w: World): number | null {
  const { part } = w.run;
  // her whole roof, because she comes from both ends of it
  if (part === ROOFS_PART.fight) return NEST.mid + ((w.heroes.find((h) => h.on)?.x ?? NEST.mid) - NEST.mid) * 0.2;
  if (part === ROOFS_PART.falls) return GAP.from + 90;
  if (part === ROOFS_PART.comes || part === ROOFS_PART.sits) return HERS.x + 40;
  return null;
}
