import { FLOOR } from '../../sim/rooms';
import { boyzOf, missing, SPOTS } from '../../sim/scenes/blue/boyz';
import { redFloor } from '../../sim/scenes/blue/claps';
import { isGoldNow, landed, nowOf, pieces } from '../../sim/scenes/blue/now';
import { BOWL, BOYZ, CLAP, GRAB, NOW } from '../../sim/scenes/blue/plan';
import { STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { signOf } from '../../sim/signatures';
import { ACT, FOE, ZONE, type Hero } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from '../blocks/flat';
import type { ClipOf, Put } from '../cast';
import { frameAt, frameOver } from '../clips';
import { oneSign } from '../signs';
import { arm, grabbing } from './ways';

const NAMES = ['jarl', 'spider', 'ink', 'coach'] as const;
export const HUES = [0xff7a2f, 0xff3b4e, 0xa066ff, 0x3bd671] as const;
const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));

/** How many pieces of the mask are gone, also while the last ones are coming off. */
export function offBy(w: World): number {
  if (w.run.part > STEP.stand) return w.run.part === STEP.last ? 4 : 0;
  if (w.run.part !== STEP.stand) return 0;
  const z = boyzOf(w);
  return z ? z.h + Math.max(0, Math.floor((z.t - BOYZ.still - BOYZ.hits) / BOYZ.each) + 1) : pieces(w);
}

/** Behind the crew: what is under the mask, the blisters, and the arm that holds on to dinner. */
export function standBack(w: World, put: Put, clip: ClipOf, x: number, y: number): void {
  const { tick } = w.run;
  const off = offBy(w);
  if (off >= 4) put('undermask', frameAt(clip('undermask', 'q4'), tick), x, y);
  else for (let k = 0; k < off; k++) put('undermask', frameAt(clip('undermask', `q${k}`), tick + k * 11), x, y);
  if (w.run.part !== STEP.stand) return;
  for (const f of w.foes) {
    if (f.kind !== FOE.blister) continue;
    // it swells before it is worth hitting
    const grows = f.t < 12 ? 6 - f.t * 0.5 : 0;
    put('blister', frameAt(clip('blister', f.flash > 0 ? 'hurt' : 'loop'), tick + f.tag * 9), f.x, f.y + grows);
  }
}

/** The bowl: four parts, one for each of them. Whoever is not here tonight has a grey one. */
export function standBowl(w: World, put: Put, clip: ClipOf, swing: number): void {
  const { tick, partT } = w.run;
  if (w.run.part === STEP.last) {
    // the hand lets go, and dinner comes down to where everybody can reach it
    const y = BOWL.y + Math.min(66, partT * 1.2);
    put('stinkgrip', frameAt(clip('stinkgrip', 'loop'), tick), BOWL.x, BOWL.y - 6 - partT * 2.4);
    put('standbowl', clip('standbowl', 'empty').frames[0] ?? 0, BOWL.x, y);
    for (let k = 0; k < 4; k++) put('standbowl', frameAt(clip('standbowl', `f${k}`), tick), BOWL.x, y);
    return;
  }
  const z = nowOf(w);
  const pulls = z && z.t < NOW.gold ? Math.sin(tick * 0.9) * share(z.t, 0, NOW.gold) * 2 : 0;
  let x = BOWL.x + Math.round(Math.sin(tick * 0.03) * 3 + swing + pulls);
  let y = BOWL.y + Math.round(Math.sin(tick * 0.05) * 2);
  // it drops, and the hand is faster than you
  if (grabbing(w, put, clip, (gx, gy) => ([x, y] = [gx, gy])) && partT < GRAB.caught) return;
  arm(put, clip, tick, x, y - 6);
  put('standbowl', clip('standbowl', 'empty').frames[0] ?? 0, x, y);
  const boyz = boyzOf(w);
  const came = boyz ? missing(w).slice(0, Math.max(0, Math.floor((boyz.t - BOYZ.still - BOYZ.hits) / BOYZ.each) + 1)) : [];
  for (let k = 0; k < 4; k++) {
    const i = seatOf(w, k);
    const h = w.heroes[i];
    const full = came.includes(k) || (!!h?.on && (landed(w, i) || h.special >= 100));
    if (full) put('standbowl', frameAt(clip('standbowl', `f${k}`), tick), x, y);
    else if (h?.on) put('standbowl', clip('standbowl', `p${k}`).frames[Math.floor((h.special / 100) * 6)] ?? 0, x, y);
  }
}

/** Whose part this is: the hero of that color. Two of the same share out what is left. */
export function seatOf(w: World, part: number): number {
  const seats = [-1, -1, -1, -1];
  w.heroes.forEach((h, i) => h.on && seats[h.kind] === -1 && (seats[h.kind] = i));
  w.heroes.forEach((h, i) => {
    if (!h.on || seats.includes(i)) return;
    const free = seats.indexOf(-1);
    if (free >= 0) seats[free] = i;
  });
  return seats[part] ?? -1;
}

/** In front of everybody: two hands, and friends who come in while time stands still. */
export function standFront(w: World, put: Put, clip: ClipOf): void {
  const { tick } = w.run;
  for (const z of zonesOf(w, ZONE.clap)) {
    const comes = share(z.t, 0, 16);
    const back = share(z.t, CLAP.locks, CLAP.meets - 9);
    const shut = share(z.t, CLAP.meets - 9, CLAP.meets);
    const away = share(z.t, CLAP.meets + 14, CLAP.gone);
    const gap = 74 + (1 - comes) * 150 + back * 26 - shut * shut * 84 + away * 180;
    const name = z.t >= CLAP.meets - 3 && away < 0.2 ? 'clap' : z.t > CLAP.locks ? 'ready' : 'open';
    const shake = name === 'ready' ? Math.sin(tick * 1.6) * 2 : 0;
    for (const s of [-1, 1])
      put('moonhand', frameAt(clip('moonhand', name), tick), z.x + s * (gap + 8) + shake, FLOOR + 4, { face: s < 0 ? 1 : -1 });
  }
  const z = boyzOf(w);
  if (!z || z.t < BOYZ.still) return;
  missing(w).forEach((kind, n) => {
    const at = z.t - BOYZ.still - n * BOYZ.each;
    if (at < 0 || at > 96) return;
    cameo(w, kind, at, SPOTS[n % SPOTS.length]!, put, clip);
  });
}

/** One friend, one second: he slides in, and it is already the best part of his signature. */
function cameo(w: World, kind: number, at: number, x: number, put: Put, clip: ClipOf): void {
  const name = `${NAMES[kind]}sign`;
  const face = x > BOWL.x ? -1 : 1;
  const { hit, last } = signOf(kind);
  const t = Math.max(2, Math.min(last - 1, hit - BOYZ.hits + at));
  const slides = (1 - Math.min(1, at / 9)) ** 2 * 230;
  const h = { ...w.heroes[0]!, kind, act: ACT.signature, t, x: x - face * slides, y: FLOOR, face, on: 1, grounded: 1, combo: 0 } as Hero;
  const alpha = at > 78 ? 1 - (at - 78) / 18 : 1;
  oneSign(w, h, put, clip, alpha, () => put(name, frameOver(clip(name, 'sign'), t, last), h.x, h.y, { face, alpha, rim: HUES[kind] }));
}

const C = { ink: 0x120b2b, white: 0xffffff, gold: 0xffc145, pale: 0xfff0a8, red: 0xff2a3c } as const;

/** The floor that is going to hurt is red, with teeth that point up. The ring says when. */
export function standLight(to: Flat, w: World, left: number, width: number): void {
  const { tick } = w.run;
  for (const r of redFloor(w)) {
    const beat = 0.5 + 0.5 * Math.sin(tick * (0.16 + (1 - r.left) * 0.5));
    const wide = r.to - r.from;
    to.box(r.from, FLOOR - 2, wide, 9, C.ink, 0.5);
    to.box(r.from, FLOOR, wide, 5, C.red, 0.55 + beat * 0.45);
    for (const x of [r.from, r.to - 3]) to.box(x, FLOOR - 14, 3, 20, C.red);
    for (let x = r.from + 6; x < r.to - 8; x += 14)
      for (let k = 0; k < 5; k++) to.box(x + k, FLOOR - 1 - k, 9 - k * 2, 1, beat > 0.5 ? C.white : C.red, 0.9);
    to.box(r.from, FLOOR - Math.min(74, r.high), wide, Math.min(74, r.high), C.red, 0.07 + 0.07 * beat);
  }
  const z = nowOf(w);
  const turns = w.heroes.some((h, i) => h.on && !landed(w, i));
  if (z && turns) ring(to, w, z.t, z.w, isGoldNow(z), left, width);
  const boyz = boyzOf(w);
  if (boyz && boyz.t < 10) to.box(left - 4, -50, width + 8, 340, C.white, 0.7 * (1 - boyz.t / 10));
}

/** Gold means now, and nothing else on this screen may say it before. */
const WAITS = 0x5a86dc;

/** It closes with four beats, and then it is thick and gold for as long as you may. */
function ring(to: Flat, w: World, t: number, ends: number, gold: boolean, left: number, width: number): void {
  const { x, y } = { x: BOWL.x, y: BOWL.y + 12 };
  const { tick } = w.run;
  // everything else gets out of its way
  const dark = share(t, 0, 20) * 0.34;
  to.box(left - 4, -50, width + 8, FLOOR + 50 + 6, C.ink, gold ? dark * 0.4 : dark);
  if (t < NOW.gold) {
    const beat = (t % NOW.beat) / NOW.beat;
    const step = Math.floor(t / NOW.beat);
    // it jumps closer on every beat and waits there
    const r = 58 + (4 - step - Math.min(1, beat * 2.6)) * 34 + 0;
    for (const [d, color] of [[-2, C.ink], [2, C.ink], [0, C.pale], [1, WAITS], [-1, WAITS]] as const) to.ring(x, y, r + d, color); // prettier-ignore
    // four drums, one lamp each
    for (let k = 0; k < 4; k++) {
      const [bx, by] = [x - 33 + k * 22, 204];
      to.disc(bx, by, 7, C.ink);
      to.disc(bx, by, k <= step ? 5 : 3, k <= step ? WAITS : 0x4a3a78);
      if (k === step && beat < 0.3) to.disc(bx, by, 7, C.white);
    }
  }
  if (!gold) return;
  const rest = share(ends - t, 0, NOW.wide);
  const puls = Math.sin(tick * 0.5) * 3;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + tick * 0.03;
    to.line(x + Math.cos(a) * 68, y + Math.sin(a) * 68, x + Math.cos(a) * (84 + puls * 2), y + Math.sin(a) * (84 + puls * 2), 3, i % 2 ? C.gold : C.pale); // prettier-ignore
  }
  for (let d = -5; d <= 5; d++) to.ring(x, y, 60 + puls * 0.4 + d, Math.abs(d) > 3 ? C.ink : Math.abs(d) < 2 ? C.white : C.gold, 1, rest);
  for (const [d, a] of [[0, 0.16], [14, 0.14], [28, 0.14]] as const) to.disc(x, y, 58 - d, C.gold, a); // prettier-ignore
}
