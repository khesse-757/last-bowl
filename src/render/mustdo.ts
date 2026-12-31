import { ARENA } from '../sim/scenes/rooms';
import { buttonsOf, GATES } from '../sim/scenes/kitchen';
import { BREATH, VENT } from '../sim/scenes/guards';
import { BELLS } from '../sim/scenes/rooftops';
import { FOE, MODE, ZONE, type Foe, type Zone } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** Pieces of a wall are this high. */
const PIECE = 33;

/** Walls that open. What opens them is painted on them. */
export function walls(w: World, put: Put, clip: ClipOf): void {
  for (const z of w.zones) {
    if (z.kind !== ZONE.solid || z.owner === 2 || z.owner === 16) continue;
    if (z.owner === 1 && z.x === GATES[0]) boxes(z, put, clip);
    else if (z.owner === 1 && z.x === ARENA.from) put('colddoor', 0, z.x, z.y);
    else slats(z, z.owner === 1 ? 'button' : z.owner === 14 ? 'feet' : 'bell', put, clip);
  }
}

function boxes(z: Zone, put: Put, clip: ClipOf): void {
  for (let n = 0; n * PIECE < z.h; n++) put('boxes', clip('boxes', `box${n % 3}`).frames[0] ?? 0, z.x, z.y - n * PIECE);
}

function slats(z: Zone, sign: string, put: Put, clip: ClipOf): void {
  // at eye level of whoever stands in front of it
  const eye = z.h > PIECE * 2 ? 1 : 0;
  for (let n = Math.ceil(z.h / PIECE) - 1; n >= 0; n--) {
    const name = n === eye ? sign : n ? 'mid' : 'foot';
    put('slats', clip('slats', name).frames[0] ?? 0, z.x, z.y - n * PIECE);
  }
}

/** Bells and red buttons. They move until somebody hits them, and then they are done. */
export function presses(w: World, put: Put, clip: ClipOf): void {
  const roofs = w.room.scene === 4;
  const spots = roofs ? BELLS : w.room.scene === 2 && w.run.part < 2 ? buttonsOf(w) : [];
  const sheet = roofs ? 'bigbell' : 'redbutton';
  spots.forEach((s, n) => {
    const tag = roofs ? BELLS[n]!.opens : n + 1;
    const f = w.foes.find((o) => o.kind === FOE.lever && o.tag === tag && o.mode !== MODE.dying);
    if (!f)
      return void (roofs || w.run.part === 1 ? put(sheet, clip(sheet, 'done').frames[0] ?? 0, s.x, roofs ? feet(s.y) : s.y) : undefined);
    put(sheet, frameAt(clip(sheet, 'loop'), w.run.tick + n * 9), s.x, roofs ? feet(s.y) : s.y, { flash: f.flash > 0 });
  });
}

/** A bell on the ground hangs a little higher than its posts stand. */
const feet = (y: number): number => (y > 200 ? y + 10 : y);
const wornOf = (f: Foe): number => (f.hp > f.max * 0.66 ? 0 : f.hp > f.max * 0.33 ? 1 : 2);

/** Boards over a hole, with an arrow that says the way goes through here. */
function planks(f: Foe, t: number, put: Put, clip: ClipOf): void {
  put('planks', frameAt(clip('planks', `${f.tag > 100 ? 'gold' : 'worn'}${wornOf(f)}`), t + f.id * 7), f.x, f.y, { flash: f.flash > 0 });
  dust(f.x, f.y, t + f.id * 13, put, clip);
  put('goarrow', frameAt(clip('goarrow', 'up'), t + f.id * 5), f.x, f.y + 26);
}

function dust(x: number, y: number, t: number, put: Put, clip: ClipOf): void {
  const u = t % 50;
  if (u < 30) put('fx', frameAt(clip('fx', 'dust'), u), x - 14 + ((t - u) % 7) * 5, y + 2 + u * 0.6, { alpha: 0.7 - u / 50 });
}

/** Three machines, three ways to be a problem: one stamps, one breathes, one runs away from you. */
export function machines(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  for (const f of w.foes) {
    if (f.kind !== FOE.vent || (f.mode === MODE.dying && f.t % 4 < 2)) continue;
    const worn = wornOf(f);
    // gold edge: hit this. Nothing else in the scene has one
    const more = { flash: f.flash > 0, face: f.tag === VENT.legs ? -f.face : 1, rim: t % 40 < 28 ? 0xffd34d : 0xfff6d8 };
    if (f.tag === VENT.guarded) put('pump', frameAt(clip('pump', `w${worn}`), t), f.x, f.y, more);
    else if (f.tag === VENT.legs)
      put('runner', frameAt(clip('runner', f.rest > 20 ? 'tired' : `w${worn}`), Math.abs(f.vx) > 0.4 ? t : 0), f.x, f.y, more);
    else {
      const breath = (w.run.t + 40) % (BREATH.in + BREATH.out);
      const shut = f.mode === MODE.warnSlam;
      const { frames } = clip('lung', `in${worn}`);
      // it gets bigger and bigger, and you can see how close it is to letting go
      put(
        'lung',
        shut ? frameAt(clip('lung', 'out0'), t) : (frames[Math.min(2, Math.floor((breath / BREATH.in) * 3))] ?? 0),
        f.x,
        f.y,
        more,
      );
      if (!shut)
        for (let i = 0; i < 6; i++) {
          // air, on its way in
          const u = 1 - ((t * 1.4 + i * 37) % 150) / 150;
          for (const s of [-1, 1])
            put('fx', frameAt(clip('fx', 'dust'), 8), f.x + s * u * 170, f.y - 22 - ((i * 13) % 40) * u, {
              alpha: 0.75 - u * 0.5,
              tint: 0xd9e85c,
            });
        }
    }
    if (f.tag === VENT.guarded) dust(f.x + 34, f.y - 96, t + f.id * 13, put, clip);
  }
}

export const mustdo = (w: World, put: Put, clip: ClipOf): void => {
  if (w.room.scene === 3)
    for (const f of w.foes) if (f.kind === FOE.crate && f.tag >= 10 && (f.hp > 0 || f.t % 4 > 1)) planks(f, w.run.tick, put, clip);
  walls(w, put, clip);
  presses(w, put, clip);
  machines(w, put, clip);
};
