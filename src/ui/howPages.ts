import { BTN } from '../sim/input';
import { spawnFoe } from '../sim/enemies';
import { ACT, FOE, HERO, MODE, PICKUP, type Hero } from '../sim/state';
import { statsOf } from '../sim/stats';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import type { Demo } from './demo';
import { COLORS } from './painter';

/** A meter in the corner of a picture, the same colors as in the game. */
function meter(g: CanvasRenderingContext2D, share: number, color: string, x = 6, y = 5, w = 62): void {
  g.fillStyle = '#120a20';
  g.fillRect(x, y, w, 8);
  g.fillStyle = color;
  g.fillRect(x + 1, y + 1, Math.round((w - 2) * Math.max(0, Math.min(1, share))), 6);
}
const me = (w: World): Hero => w.heroes[0] as Hero;
const health = (g: CanvasRenderingContext2D, w: World): void => {
  const share = me(w).hp / statsOf(w.tune, me(w).kind).health;
  meter(g, share, share < 0.35 ? '#ff5f6b' : '#6fdc5a');
};
/** Pressed for a few steps, let go in between. */
const tap = (t: number, at: readonly number[], bit: number): number => (at.some((a) => t >= a && t < a + 5) ? bit : 0);

export interface HowTile {
  /** A few words at most. The picture says the rest. */
  words: string;
  demo?: Demo;
  /** Drawn with the pieces of the screen itself. */
  screen?: 'lives' | 'cakes';
}

/** Everything a new player has to know, as fifteen little moving pictures. */
export const HOW: readonly HowTile[] = [
  { words: 'Your health', demo: { hero: HERO.jarl, foe: FOE.sock, gap: 46, last: 130, play: () => 0, over: health, look: 14 } },
  {
    words: 'Food heals',
    demo: {
      hero: HERO.jarl, gap: 0, last: 150, look: 22, over: health,
      begin: (w, _, h) => {
        h.hp *= 0.25;
        w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: 1, x: h.x + 48, y: h.y - 12, vx: 0, vy: 0, t: 0, life: 9999 });
      },
      play: (t) => (t > 34 && t < 64 ? BTN.right : 0),
    },
  },
  { words: 'Your lives', screen: 'lives' },
  { words: '40 = 1 life', screen: 'cakes' },
  {
    words: 'Chili: hits burn',
    demo: {
      hero: HERO.jarl, foe: FOE.cologne, gap: 34, last: 210, look: 16,
      begin: (_, f, h) => (Object.assign(h, { chili: 9999, safe: 9999 }), f && Object.assign(f, { hp: 260, max: 260, rest: 9999 })),
      play: (t) => tap(t, [24], BTN.smash),
    },
  },
  {
    words: 'Egg: a shield',
    demo: { hero: HERO.spider, foe: FOE.cologne, gap: 40, last: 190, look: 14, begin: (_, __, h) => Object.assign(h, { egg: 1, eggReady: 1 }), play: () => 0, over: health },
  },
  {
    words: 'Garlic: big gas',
    demo: { hero: HERO.coach, gap: 0, last: 130, follow: true, begin: (_, __, h) => Object.assign(h, { garlic: 1, gas: 100 }), play: (t) => tap(t, [16, 34, 52], BTN.jump) },
  },
  {
    words: 'Gas: jump x3',
    demo: { hero: HERO.jarl, gap: 0, last: 130, follow: true, begin: (_, __, h) => Object.assign(h, { gas: 100 }), play: (t) => tap(t, [16, 34, 52], BTN.jump), over: (g, w) => meter(g, me(w).gas / 100, COLORS[0] ?? '#ff7a2f') },
  },
  {
    words: 'COACH: hold jump, float',
    demo: { hero: HERO.coach, gap: 0, last: 170, follow: true, play: (t) => (t > 16 && t < 60 ? BTN.jump : 0) },
  },
  {
    words: 'Hold shoot, let go',
    demo: {
      hero: HERO.spider, foe: FOE.sock, gap: 92, last: 170, look: 44,
      begin: (w, f, h) => {
        Object.assign(h, { safe: 9999 });
        if (f) f.rest = 9999;
        for (const x of [130, 160]) Object.assign(spawnFoe(w, FOE.sock, h.x + x, h.y), { rest: 9999, face: -1 });
      },
      play: (t) => (t > 16 && t < 80 ? BTN.shoot : 0),
    },
  },
  {
    words: 'Full? Special!',
    demo: {
      hero: HERO.ink, foe: FOE.sock, gap: 60, last: 250, look: 26,
      begin: (_, f, h) => (Object.assign(h, { special: 100, safe: 9999 }), f && (f.rest = 9999)),
      play: (t) => tap(t, [50], BTN.special),
      over: (g, w, t) => meter(g, me(w).special / 100, t % 12 < 6 ? '#ffd34d' : '#fff3b8'),
    },
  },
  {
    words: 'Red: get away!',
    demo: { hero: HERO.spider, foe: FOE.cologne, gap: 40, last: 112, look: 14, begin: (_, f) => f && (f.rest = 8), play: (_, __, f) => (f && (f.mode === MODE.warn || f.mode === MODE.act) && f.t > 14 ? BTN.left : 0) },
  },
  {
    words: 'Down: duck under it',
    demo: { hero: HERO.jarl, foe: FOE.bug, gap: 74, last: 150, look: 30, begin: (_, f) => f && (f.rest = 8), play: (_, w, f) => (f?.mode === MODE.warn || w.missiles.length ? BTN.down : 0) },
  },
  {
    words: 'Gold stars: hit!',
    demo: {
      hero: HERO.jarl, foe: FOE.rat, gap: 34, last: 165, look: 14,
      begin: (_, f, h) => (Object.assign(h, { safe: 9999 }), f && Object.assign(f, { mode: MODE.dazed, t: 0 })),
      play: (t) => tap(t, [70, 92, 114, 136], BTN.smash),
    },
  },
  {
    words: 'Help a friend',
    demo: {
      hero: HERO.jarl, friends: [HERO.coach], gap: 0, last: 260, look: 24,
      begin: (w, _, h) => w.heroes[1] && Object.assign(w.heroes[1], { x: h.x + 62, y: h.y, hp: 0, act: ACT.down, grounded: 1, t: 0, face: -1 }),
      play: (t, w, _, h) => (t > 24 && (w.heroes[1]?.x ?? 0) - h.x > 26 ? BTN.right : 0),
      over: (g, w) => {
        const o = w.heroes[1];
        if (o?.act === ACT.down) meter(g, o.revive / steps(w.tune.down.reviveMs), '#8affb0', 34, 12, 40);
      },
    },
  },
]; // prettier-ignore
