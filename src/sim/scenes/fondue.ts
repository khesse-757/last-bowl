import { heroHigh } from '../body';
import { hitFoe, hurtHero } from '../combat';
import { CAUSE, ACT, FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { boss, tough } from './cheese';
import { FIRST, first, glide, say, thing, things, up, zone, zonesOf, type Goal } from './kit';

/** What floats: two table tops, a door and a very large cracker. */
const FLOATS = [105, 288, 472, 655] as const;
const LOW = 226;
const HIGH = 158;
const WARN = 62;

export const fondueFloor = (): number => 900;

export function fondueStart(w: World): void {
  w.run.a = LOW;
  FLOATS.forEach((x) => zone(w, ZONE.plat, x, LOW - 6, 92, 8, { owner: 7 }));
  // everybody is standing on something when it starts
  up(w).forEach((h, n) => Object.assign(h, { x: FLOATS[n % 4]! + (n - 1.5) * 4, y: LOW - 6, vy: 0, grounded: 1, safe: 90 }));
  Object.assign(thing(w, FOE.cheese, 380, LOW + 12, tough(w, 480)), { mode: MODE.calm, face: -1 });
  say(w, 31);
}

/** The cheese rises and falls, and he reaches for whoever is standing around in it. */
export function fondueStep(w: World): void {
  const { run } = w;
  const t = run.partT;
  // slow swell, with a small warning before it comes up
  const wave = (1 - Math.cos((t / 620) * Math.PI * 2)) / 2;
  const level = LOW - (LOW - HIGH) * wave;
  if (t % 620 === 60) w.emit('smell', 380, level);
  const rise = level - run.a;
  run.a = level;
  zonesOf(w, ZONE.plat, 7).forEach((z, n) => {
    const heavy = up(w).some((h) => h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < 50) ? 2 : 0;
    const goal = level - 7 + Math.sin(t * 0.05 + n * 1.7) * 2 + heavy;
    glide(w, z, Math.sin(t * 0.011 + n) * 0.22, goal - z.y + rise * 0);
  });
  const f = boss(w);
  if (f) {
    f.x = 380 + Math.sin(t * 0.008) * 250;
    f.y = level + 14;
    f.face = up(w)[0] && up(w)[0]!.x > f.x ? 1 : -1;
    f.mode = f.cling > 0 && f.cling-- ? MODE.dazed : MODE.calm;
  }
  // strings: next to people, never more than one each and one spare
  const most = 1 + Math.min(3, w.crew);
  if (t > 100 && t % Math.max(58, 104 - w.crew * 12) === 0 && things(w, FOE.string).length < most) {
    const crew = up(w);
    const h = crew[Math.floor(t / 58) % Math.max(1, crew.length)];
    if (h) {
      const side = Math.floor(t / 104) % 2 ? 1 : -1;
      const x = Math.max(30, Math.min(730, h.x + side * 34));
      Object.assign(thing(w, FOE.string, x, level, tough(w, 15), 0), { face: -side });
      w.emit('warn', x, level - 78);
    }
  }
  w.heroes.forEach((h, i) => h.on && hot(w, i, h, level));
}

function hot(w: World, i: number, h: Hero, level: number): void {
  if (h.y < level + 1) return;
  if (h.act === ACT.down) {
    Object.assign(h, { y: level, vy: 0, vx: 0, grounded: 1 });
    return;
  }
  hurtHero(w, i, w.crew > 1 ? 7 : 11, 1, true, CAUSE.fondue);
  if (h.act === ACT.down) return;
  // it throws him toward something that floats
  const float = FLOATS.reduce((a, b) => (Math.abs(b - h.x) < Math.abs(a - h.x) ? b : a));
  Object.assign(h, { y: level - 2, vy: -7.6, vx: Math.sign(float - h.x) * 1.6, grounded: 0, airUsed: 0, canCut: 0, act: ACT.free });
  w.emit('splash', h.x, level, i);
}

/** One long string: up it comes, it leans back, it slaps. Cut, it snaps into his own face. */
export function stretch(w: World, f: Foe): void {
  f.y = w.run.a + 2;
  if (f.t < WARN) return;
  const slap = (f.t - WARN) % 90;
  if (slap === 0) w.emit('snapback', f.x, f.y - 40);
  if (slap < 14)
    w.heroes.forEach((h, i) => {
      if (!h.on || h.act === ACT.down || Math.abs(h.x - f.x) > 44 || h.y - heroHigh(w, h) > f.y || h.y < f.y - 74) return;
      hurtHero(w, i, 12 / (1 + (w.crew - 1) * 0.3), Math.sign(h.x - f.x) || 1, false, CAUSE.fondue);
    });
  if (f.t > WARN + 200) w.foes = w.foes.filter((o) => o !== f);
}

/** Called when a string is cut. */
export function snap(w: World, who: number): void {
  const f = boss(w);
  first(w, FIRST.string, Math.max(0, who));
  if (!f) return;
  w.emit('snapback', f.x, f.y - 30);
  f.cling = 60;
  hitFoe(w, f, {
    damage: 46 * (1 + (w.crew - 1) * 0.25),
    dir: 1,
    push: 0,
    lift: 0,
    stunMs: 0,
    who,
    from: 'snap',
    freezeMs: 60,
    shake: 3,
  });
}

export function fondueGuide(w: World, i: number, h: Hero): Goal {
  const floats = zonesOf(w, ZONE.plat, 7);
  const near = (x: number) => floats.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  const string = things(w, FOE.string).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  const mine = near(h.x);
  if (string && Math.abs(string.x - h.x) < 110) {
    const x = Math.max(mine.x - 36, Math.min(mine.x + 36, string.x - Math.sign(string.x - h.x || 1) * 26));
    return { x, y: h.y, hit: true };
  }
  // a crew spreads out over what floats
  const home = floats[w.crew > 1 ? i % 4 : floats.indexOf(mine)] ?? mine;
  if (home === mine) return { x: home.x, y: h.grounded ? h.y : home.y };
  const to = floats[floats.indexOf(mine) + Math.sign(home.x - mine.x)] ?? home;
  return { x: to.x, y: Math.abs(h.x - mine.x) > 24 ? to.y - 34 : h.y, hurry: true };
}
