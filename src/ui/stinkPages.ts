import { spawnFoe } from '../sim/enemies';
import { BTN } from '../sim/input';
import { FLOOR } from '../sim/rooms';
import { FOE, HERO, MODE, type Foe, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import type { Demo } from './demo';

export interface StinkPage {
  kind: number;
  line: string;
  watch: string;
  beat: string;
  /** Heroes who find him easy. */
  great: readonly number[];
  watching: Demo;
  beating: Demo;
  /** A boss lives here, and this is where his fight starts. */
  scene?: number;
  part?: number;
}

const { left, right, up, down, jump, smash, shoot } = BTN;
const { jarl, spider, ink, coach } = HERO;
type Play = NonNullable<Demo['play']>;

const warns = (f?: Foe): boolean => f?.mode === MODE.warn || f?.mode === MODE.warnSlam;
const acts = (f?: Foe): boolean => f?.mode === MODE.act || f?.mode === MODE.slam;
/** Short presses, one every `every` steps. */
const tap = (t: number, bit: number, every = 18): number => (t % every < 3 ? bit : 0);
/** Walks up to him and swings. */
const brawl =
  (reach: number): Play =>
  (t, _w, f, h) => {
    if (!f || f.mode === MODE.dying) return 0;
    const dx = f.x - h.x;
    return Math.abs(dx) > reach ? (dx > 0 ? right : left) : tap(t, smash, 14) | (dx * h.face < 0 ? (dx > 0 ? right : left) : 0);
  };
/** Swings when something flying gets close enough. */
const bat =
  (near: number): Play =>
  (_t, w, _f, h) =>
    w.missiles.some((m) => !m.back && Math.hypot(m.x - h.x, m.y - (h.y - 20)) < near) ? smash : 0;
/** Down on his head: up, over, and a swing from above. */
const overHead =
  (from: number): Play =>
  (t) => {
    const n = t - from;
    return n < 0 ? 0 : n < 14 ? jump | right : n < 20 ? right : n === 20 ? smash : 0;
  };
const up2 = (w: World, f?: Foe): void => void Object.assign(f ?? {}, { y: FLOOR - 100, grounded: 0, rest: 30, id: w.id() | 1 });

export const STINK: readonly StinkPage[] = [
  {
    kind: FOE.sock,
    line: 'Lost his partner in the wash. Blames you.',
    watch: 'He ducks down, then he jumps.',
    beat: 'Any swing. If he hangs on, swing or fart.',
    great: [jarl, spider, ink, coach],
    watching: { hero: ink, foe: FOE.sock, gap: 84, last: 170, play: (_t, _w, f) => (warns(f) && (f?.t ?? 0) > 6 ? left : acts(f) ? left : 0) },
    beating: { hero: spider, foe: FOE.sock, gap: 70, last: 130, begin: (_w, f) => Object.assign(f ?? {}, { rest: 999 }), play: brawl(30) },
  },
  {
    kind: FOE.cologne,
    line: 'He says it is a light evening scent.',
    watch: 'The bottle goes up. Then the air is bad.',
    beat: 'Stay low. Down and Shoot goes under it.',
    great: [spider, coach],
    watching: { hero: jarl, foe: FOE.cologne, gap: 84, last: 210, play: (_t, _w, f) => (warns(f) ? left : 0) },
    beating: { hero: coach, foe: FOE.cologne, gap: 96, last: 230, play: (t) => down | tap(t, shoot, 16) },
  },
  {
    kind: FOE.bug,
    line: 'Practices in front of a mirror.',
    watch: 'He kneels and takes aim. Three shots.',
    beat: 'Duck under them, or Smash them right back.',
    great: [jarl, ink],
    watching: { hero: spider, foe: FOE.bug, gap: 130, last: 190, play: (_t, w, f) => (warns(f) || acts(f) || w.missiles.length ? down : 0) },
    beating: { hero: jarl, foe: FOE.bug, gap: 130, last: 170, play: bat(60) },
  },
  {
    kind: FOE.raccoon,
    line: 'Everything in that bin was his. It still is.',
    watch: 'A red ring: that is where the egg lands.',
    beat: 'Smash the egg and he gets it back.',
    great: [jarl, coach],
    watching: { hero: coach, foe: FOE.raccoon, gap: 130, last: 200, play: (_t, w) => (w.missiles.length ? left : 0) },
    beating: { hero: jarl, foe: FOE.raccoon, gap: 130, last: 170, play: bat(62) },
  },
  {
    kind: FOE.rat,
    line: 'Nobody has seen the pot.',
    watch: 'He leans back, then he shoves.',
    beat: 'Jump over the lid and Smash his head.',
    great: [jarl, spider, coach],
    watching: {
      hero: ink,
      foe: FOE.rat,
      gap: 66,
      last: 200,
      look: 0,
      begin: (_w, f) => Object.assign(f ?? {}, { rest: 10 }),
      play: (_t, _w, f) => (warns(f) && (f?.t ?? 0) > 8 ? left : 0),
    },
    beating: { hero: spider, foe: FOE.rat, gap: 86, last: 190, begin: (_w, f) => Object.assign(f ?? {}, { rest: 999 }), play: (t, w, f, h) => (t < 70 ? overHead(24)(t, w, f, h) : brawl(32)(t, w, f, h)) },
  },
  {
    kind: FOE.duster,
    line: 'Flies, therefore it drops things.',
    watch: 'It tilts, then it crosses right over you.',
    beat: 'Up and Shoot. Or land on it.',
    great: [spider, coach],
    watching: { hero: jarl, foe: FOE.duster, gap: 105, last: 230, begin: up2, play: (_t, w, f) => (acts(f) || w.missiles.length ? left : 0) },
    beating: {
      hero: coach,
      foe: FOE.duster,
      gap: 30,
      last: 130,
      begin: (w, f) => (up2(w, f), Object.assign(f ?? {}, { rest: 999 })),
      play: (t) => (t > 20 ? up | tap(t, shoot, 20) : 0),
    },
  },
  {
    kind: FOE.can,
    line: 'Good for your heart. Bad for the room.',
    watch: 'It hisses, it glows, it runs at you.',
    beat: 'Smash it at somebody you like less.',
    great: [jarl, spider],
    watching: {
      hero: ink,
      foe: FOE.can,
      gap: 120,
      last: 210,
      look: 20,
      play: (_t, _w, f, h) => {
        const near = f && acts(f) && Math.abs(f.x - h.x) < 74;
        return near || !h.grounded ? jump | right : 0;
      },
    },
    beating: {
      hero: jarl,
      foe: FOE.can,
      gap: 110,
      last: 170,
      begin: (w) => Object.assign(spawnFoe(w, FOE.sock, 540, FLOOR), { mode: MODE.stunned, stun: 250 }),
      play: (_t, _w, f, h) => (f && acts(f) && f.x - h.x < 62 ? smash : 0),
    },
  },
  {
    kind: FOE.flies,
    line: 'They were here before the banana.',
    watch: 'They bunch up, then they dart.',
    beat: 'One fart and they cough and drop. A plain Smash works too.',
    great: [jarl, ink],
    watching: { hero: jarl, foe: FOE.flies, gap: 100, last: 190, begin: (_w, f) => Object.assign(f ?? {}, { y: FLOOR - 30 }), play: (_t, _w, f) => (acts(f) || (warns(f) && (f?.t ?? 0) > 16) ? left : 0) },
    beating: {
      hero: jarl,
      foe: FOE.flies,
      gap: 14,
      last: 190,
      begin: (_w, f, h: Hero) => (Object.assign(f ?? {}, { y: FLOOR - 34, rest: 999 }), (h.gas = 100)),
      play: (t, _w, f, h) => {
        if (t < 60) return t > 20 && t < 26 ? jump : t > 32 && t < 36 ? jump : t > 42 && t < 48 ? jump : 0;
        return h.grounded ? brawl(24)(t, _w, f, h) : 0;
      },
    },
  },
  {
    kind: FOE.washer,
    line: 'Has not been emptied since it was installed.',
    watch: 'Plates high and low. Then it breathes in.',
    beat: 'Smash four plates back into its mouth.',
    great: [jarl, coach],
    watching: { hero: spider, foe: FOE.washer, gap: 130, last: 236, play: (_t, w, _f, h) => { const m = w.missiles.find((o) => o.x > h.x - 10 && o.x < h.x + 70); if (!h.grounded) return h.vy < 0 ? jump : 0;
        return !m ? 0 : m.y < h.y - 26 ? down : jump; } },
    beating: { hero: jarl, foe: FOE.washer, gap: 130, last: 300, begin: (_w, f) => Object.assign(f ?? {}, { tag: 2 }), play: (t, w, f, h) => f?.mode === MODE.dazed ? brawl(58)(t, w, f, h) : h.x > 402 && h.act === 0 && !w.missiles.some((m) => !m.back && m.x - h.x < 70) ? left : bat(58)(t, w, f, h) },
  },
  {
    kind: FOE.crop,
    line: 'Licensed for one raccoon and no passengers.',
    watch: 'It stops above you. Walk away, now.',
    beat: 'After the dive its engine is open. Go.',
    great: [jarl, ink],
    watching: {
      hero: coach,
      foe: FOE.crop,
      gap: 0,
      last: 230,
      look: -20,
      begin: (_w, f) => Object.assign(f ?? {}, { y: FLOOR - 100, tag: 1, mode: MODE.warnSlam, bounces: 1, grounded: 0 }),
      play: (_t, _w, f, h) => (h.x > 322 && warns(f) && (f?.t ?? 0) > 18 ? left : 0),
    },
    beating: {
      hero: jarl,
      foe: FOE.crop,
      gap: 80,
      last: 220,
      begin: (_w, f) => Object.assign(f ?? {}, { y: FLOOR - 6, mode: MODE.dazed, grounded: 0 }),
      play: brawl(46),
    },
  },
  {
    kind: FOE.cheese,
    line: 'It rolls, therefore it is.',
    watch: 'Leans back: it rolls. Crouches: it jumps.',
    beat: 'Jump over the roll. It hits the wall, you hit it.',
    great: [jarl, coach],
    watching: {
      hero: ink,
      foe: FOE.cheese,
      gap: 130,
      last: 200,
      look: 20,
      begin: (_w, f) => Object.assign(f ?? {}, { mode: MODE.warn, t: 0 }),
      play: (_t, _w, f, h) => (f && acts(f) && Math.abs(f.x - h.x) < 86 ? jump | right : !h.grounded ? jump | right : 0),
    },
    beating: {
      hero: jarl,
      foe: FOE.cheese,
      x: 100,
      gap: 0,
      look: 0,
      last: 128,
      begin: (_w, f, h) => (Object.assign(f ?? {}, { x: 60, mode: MODE.act, t: 0, vx: -3, face: -1 }), (h.face = -1)),
      play: (t, w, f, h) => (f?.mode === MODE.dazed ? brawl(44)(t, w, f, h) : 0),
    },
  },
  {
    kind: FOE.porta,
    line: 'Occupied. By something with a good arm.',
    watch: 'The door opens, and out come the rolls.',
    beat: 'Shut, it is a wall. Go in while the door is open.',
    great: [jarl, spider],
    watching: { hero: jarl, foe: FOE.porta, gap: 120, last: 230, play: (_t, w, _f, h) => (!h.grounded ? (h.vy < 0 ? jump : 0) : w.missiles.some((m) => m.x > h.x - 6 && m.x - h.x < 34) ? jump : 0) },
    beating: { hero: spider, foe: FOE.porta, gap: 46, last: 200, begin: (_w, f) => Object.assign(f ?? {}, { mode: MODE.act, t: 60, rest: 0 }), play: (t) => tap(t, smash, 12) },
  },
  {
    kind: FOE.dog,
    line: 'Nobody has ever been this happy to see you.',
    watch: 'He shakes. Everything near him gets wet.',
    beat: 'Do not. Crouch next to him, and he is yours.',
    great: [jarl, spider, ink, coach],
    watching: { hero: jarl, foe: FOE.dog, gap: 60, last: 190, begin: (_w, f) => Object.assign(f ?? {}, { rest: 4 }), play: (_t, _w, f) => (warns(f) ? left : 0) },
    beating: { hero: coach, foe: FOE.dog, gap: 30, last: 260, begin: (_w, f) => Object.assign(f ?? {}, { rest: 60 }), play: (t, _w, f) => (f?.tag ? (t % 200 < 60 ? right : 0) : down) },
  },
]; // prettier-ignore
