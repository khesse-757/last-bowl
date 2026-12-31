import { heroHigh } from '../body';
import { FLOOR } from '../rooms';
import { hitFoe, hurtHero } from '../combat';
import { CAUSE, ACT, FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { boss, tough } from './cheese';
import { FIRST, first, glide, thing, things, up, zone, zonesOf, type Goal } from './kit';

/** What floats: two table tops, a door and a very large cracker. */
const FLOATS = [105, 288, 472, 655] as const;
const LOW = 226;
const HIGH = 158;
const WARN = 62;

/** `owner` of everything that floats. */
export const FLOAT = 7;
export const fondueFloor = (): number => 900;

/** Whatever is lying around drifts to whoever needs it, and lifts him off the street before the cheese gets there. */
export function floatsCome(w: World, t: number, long: number): void {
  if (!t) {
    const crew = w.heroes.flatMap((h, i) => (h.on ? [i] : [])).sort((a, b) => w.heroes[a]!.x - w.heroes[b]!.x);
    // everybody gets the one that is closest to where it will hang
    FLOATS.forEach((x, n) => {
      const mine = crew.find(
        (i) => FLOATS.reduce((a, c, k) => (Math.abs(c - w.heroes[i]!.x) < Math.abs(FLOATS[a]! - w.heroes[i]!.x) ? k : a), 0) === n,
      );
      zone(w, ZONE.plat, x, FLOOR + 34, 92, 8, { owner: FLOAT, hp: mine === undefined ? 0 : mine + 1 });
    });
    for (const i of crew)
      if (!w.zones.some((z) => z.owner === FLOAT && z.hp === i + 1)) {
        const free = zonesOf(w, ZONE.plat, FLOAT).filter((z) => !z.hp).sort((a, b) => Math.abs(a.x - w.heroes[i]!.x) - Math.abs(b.x - w.heroes[i]!.x))[0]; // prettier-ignore
        if (free) free.hp = i + 1;
      }
  }
  for (const z of zonesOf(w, ZONE.plat, FLOAT)) {
    const h = w.heroes[z.hp - 1];
    const u = Math.min(1, t / long);
    if (h?.on) z.x += Math.max(-7, Math.min(7, h.x - z.x));
    z.y = FLOOR + 34 - (34 + FLOOR - LOW + 6) * u;
    if (h?.on && h.y > z.y - 4) Object.assign(h, { y: Math.min(h.y, z.y), vy: Math.min(0, h.vy), grounded: 1 });
  }
}

export function fondueStart(w: World, fresh = true): void {
  w.run.a = LOW;
  if (fresh || !zonesOf(w, ZONE.plat, FLOAT).length) FLOATS.forEach((x) => zone(w, ZONE.plat, x, LOW - 6, 92, 8, { owner: FLOAT }));
  // everybody is standing on something when it starts
  if (fresh) up(w).forEach((h, n) => Object.assign(h, { x: FLOATS[n % 4]! + (n - 1.5) * 4, y: LOW - 6, vy: 0, grounded: 1, safe: 90 }));
  Object.assign(thing(w, FOE.cheese, 380, LOW + 60, tough(w, 430)), { mode: MODE.calm, face: -1 });
}

/** The cheese rises and falls, and he reaches for whoever is standing around in it. */
export function fondueStep(w: World): void {
  const { run } = w;
  const t = run.partT;
  // slow swell, with a small warning before it comes up
  const wave = (1 - Math.cos((t / 620) * Math.PI * 2)) / 2;
  const level = LOW - (LOW - HIGH) * wave;
  if (t % 620 === 60) w.emit('smell', 380, level);
  run.a = level;
  zonesOf(w, ZONE.plat, FLOAT).forEach((z, n) => {
    const heavy = up(w).some((h) => h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < 50) ? 2 : 0;
    const goal = level - 7 + Math.sin(t * 0.05 + n * 1.7) * 2 + heavy;
    // first back to its own place in the soup, and not faster than anybody can walk
    const home = Math.max(-1.6, Math.min(1.6, FLOATS[n]! - z.x));
    glide(w, z, t < 260 && Math.abs(home) > 1 ? home : Math.sin(t * 0.011 + n) * 0.22, Math.max(-3, Math.min(3, goal - z.y)));
  });
  const f = boss(w);
  if (f) {
    f.x = 380 + Math.sin(t * 0.008) * 250;
    f.y = level + 14 + Math.max(0, 46 - t);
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
      hurtHero(w, i, 12 / (1 + (w.crew - 1) * 0.2), Math.sign(h.x - f.x) || 1, false, CAUSE.fondue);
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
  const floats = zonesOf(w, ZONE.plat, FLOAT);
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
