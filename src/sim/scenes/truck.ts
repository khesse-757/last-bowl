import { toward } from '../body';
import { hitFoe, hurtHero } from '../combat';
import { dirX } from '../input';
import { CAUSE, ACT, FOE, HERO, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import {
  arc,
  fighters,
  finish,
  lastHit,
  FIRST,
  first,
  glide,
  say,
  spawnIn,
  cakes,
  thing,
  things,
  up,
  zone,
  zonesOf,
  type Scene,
} from './kit';

/** The truck stands still in the picture and the world runs past it. */
export const DECK = { x: 262, end: 700, y: 188, cab: 630 } as const;
const ROAD = 236;
export const TRAPDOOR = 575;
const SECOND = 60;
export const BRIDGE = 50 * SECOND;
/** When something comes at the crew: a sign at head height, or a barrier to jump. */
const SIGNS = [6, 12, 18, 23, 28, 33, 37, 41, 45].map((s, n) => ({ at: s * SECOND, low: n % 3 === 2 }));
const GANGS = [3, 13, 24, 35].map((s) => s * SECOND);

/** 1 for a barrier within the next second, 2 for something at head height, 0 for nothing. */
export function comingSoon(w: World): number {
  const { t } = w.run;
  const s = SIGNS.find((o) => o.at > t && o.at - t < 70);
  return s ? (s.low ? 1 : 2) : BRIDGE > t && BRIDGE - t < 110 ? 2 : 0;
}

export const truck: Scene = {
  start(w) {
    cakes(w, [...arc(330, 150, 5), ...arc(480, 130, 5)]);
  },
  step(w) {
    const { run } = w;
    const braking = run.t > BRIDGE + 150;
    run.b = toward(run.b, braking ? 0 : 8, braking ? 0.12 : 0.05);
    run.d += run.b;
    if (run.t === 90) say(w, 11);
    for (const s of SIGNS) {
      if (run.t === s.at - 70) w.emit('beep', 700, s.low ? 176 : 130, -1, s.low ? 1 : 0);
      if (run.t !== s.at) continue;
      if (s.low) zone(w, ZONE.hazard, 800, DECK.y, 18, 20, { owner: 3, hp: -7, life: 150 });
      else zone(w, ZONE.hazard, 800, DECK.y - 37, 34, 36, { owner: 2, hp: -7, life: 150 });
      // something to grab for whoever is quick
      if (!s.low) cakes(w, [[430, 172], [450, 172], [470, 172]]); // prettier-ignore
    }
    if (GANGS.includes(run.t)) {
      thing(w, FOE.scooter, 6, ROAD, 34, 0).face = 1;
      if (w.crew > 2) thing(w, FOE.scooter, -34, ROAD, 34, 1).face = 1;
    }
    // with more friends there is a second way in, at the other end
    if (w.crew > 2 && run.t > 7 * SECOND && run.t < BRIDGE - 180 && run.t % 170 === 0)
      spawnIn(w, FOE.sock, TRAPDOOR, DECK.y - 4, -1.4, -4.4);
    if (run.t === 20 * SECOND) zone(w, ZONE.plat, 40, 218, 34, 6, { owner: 9 });
    if (run.t === BRIDGE - 110) say(w, 12);
    if (run.t === BRIDGE - 60 || run.t === BRIDGE - 30) w.emit('beep', 700, 130, -1, 2);
    if (run.t === BRIDGE) zone(w, ZONE.hazard, 1010, DECK.y - 37, 420, 150, { owner: 4, hp: -9, life: 170 });
    if (run.t === BRIDGE + 30) lastHit(w, DECK.cab + 40, DECK.y - 20);
    if (run.t === BRIDGE + 120) say(w, 13);
    signs(w);
    bike(w);
    w.heroes.forEach((h, i) => h.on && road(w, i, h));
    w.foes = w.foes.filter((f) => f.kind === FOE.scooter || f.y < ROAD - 6 || !f.grounded);
    if (run.t > BRIDGE + 260) finish(w);
  },
  floor: (_, x) => (x < DECK.x - 4 || x > DECK.end ? ROAD : x > DECK.cab ? DECK.y - 22 : DECK.y),
  brain: (w, f) => (f.kind === FOE.scooter ? (ride(w, f), true) : false),
  guide(w, i) {
    const h = w.heroes[i] as Hero;
    const seat = 340 + i * 60;
    for (const z of w.zones) {
      if (z.kind !== ZONE.hazard) continue;
      const gap = z.x - z.w / 2 - h.x;
      if (gap < -z.w - 30 || gap > 110) continue;
      if (z.owner !== 3) return { x: h.x, y: h.y, duck: true };
      if (gap < 62) return { x: h.x, y: h.y - 50, hurry: true };
    }
    if (h.x < DECK.x) return { x: DECK.x + 50, y: DECK.y, hurry: true };
    return fighters(w).some((f) => f.kind !== FOE.scooter) ? null : { x: seat, y: DECK.y };
  },
};

/** Signs do not care whose head it is. */
function signs(w: World): void {
  for (const z of zonesOf(w, ZONE.hazard))
    for (const f of [...w.foes]) {
      if (f.kind === FOE.scooter || Math.abs(f.x - z.x) > z.w / 2 + 8 || f.y < z.y - z.h || f.y - 24 > z.y || f.freeze) continue;
      hitFoe(w, f, { damage: 40, dir: -1, push: 420, lift: 220, stunMs: 600, who: -1, from: 'support', freezeMs: 40, shake: 2 });
      w.emit('clang', f.x, f.y - 20);
    }
}

/** Off the truck is off the truck. The road throws you back on, with a scrape. */
function road(w: World, i: number, h: Hero): void {
  if (!h.grounded || h.y < ROAD - 3 || h.act === ACT.ledge) return;
  if (h.act === ACT.down) {
    // friends pull him back up on the tailgate
    Object.assign(h, { x: DECK.x + 24, y: DECK.y });
    return;
  }
  hurtHero(w, i, 9, 1, true, CAUSE.road);
  if (h.act === ACT.down) return;
  Object.assign(h, { vy: -7.6, vx: h.x < DECK.x ? 3.4 : -3.4, grounded: 0, act: ACT.free, airUsed: 0, canCut: 0, airMove: 1, airT: 0 });
  w.emit('splash', h.x, h.y, i);
}

/** Pulls up behind the truck, throws its passengers on board, and falls back for more. */
function ride(w: World, f: Foe): void {
  const spot = 120 + f.tag * 70;
  const { t } = f;
  f.hits = t % 30 === 0 ? 0 : f.hits;
  f.x += t < 700 ? (spot + Math.sin(t * 0.03) * 22 - f.x) * 0.03 : -2.2;
  f.y = ROAD + Math.sin(t * 0.5) * 0.7;
  if (t > 80 && t < 600 && (t + f.tag * 60) % 95 === 0) spawnIn(w, t === 285 && !f.tag ? FOE.cologne : FOE.sock, f.x, ROAD - 34, 2.7, -5.4);
  if (f.x < -50) w.foes = w.foes.filter((o) => o !== f);
}

/** A motorbike with nobody on it. SPIDER knows what to do. It rams whoever else is on the road. */
function bike(w: World): void {
  const [z] = zonesOf(w, ZONE.plat, 9);
  if (!z) return;
  const i = w.heroes.findIndex((h) => h.on && h.grounded && Math.abs(h.y - z.y) < 2 && Math.abs(h.x - z.x) < 24);
  const h = w.heroes[i];
  z.hp = h?.kind === HERO.spider ? 1 : 0;
  if (h) first(w, FIRST.bike, i);
  if (!h || h.kind !== HERO.spider) {
    glide(w, z, Math.sin(w.run.t * 0.02) * 0.4 + (z.x < 40 ? 0.4 : 0), 0);
    return;
  }
  // the stick steers the bike, and he just sits on it
  z.owner = 9;
  const dx = dirX(h.held) * 4.4;
  h.vx = 0;
  h.x = z.x;
  glide(w, z, Math.max(24, Math.min(DECK.x - 26, z.x + dx)) - z.x, 0);
  for (const f of [...things(w, FOE.scooter), ...fighters(w).filter((o) => o.y > DECK.y + 6)]) {
    if (Math.abs(f.x - z.x) > 40 || !dx || f.freeze) continue;
    hitFoe(w, f, { damage: 12, dir: Math.sign(dx), push: 260, lift: 120, stunMs: 500, freezeMs: 90, shake: 3, who: i, from: 'support' });
  }
  if (up(w).length && w.run.t % 7 === 0) w.gas.emit(z.x - 18, z.y + 8, -2.4, -0.2, HERO.spider, 0.3, i, 0);
}
