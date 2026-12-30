import { HERO_SIZE, heroHigh, toward } from '../body';
import { hurtHero } from '../combat';
import { FLOOR } from '../rooms';
import { launch } from '../missiles';
import { ARENA } from '../scenes/rooms';
import { ACT, FOE, MISSILE, MODE, type Foe, type Hero } from '../state';
import { pps } from '../tuning';
import type { World } from '../world';
import { FOE_GRAVITY } from './index';
import { go } from './kit';

/** The room it is in, from wall to wall. */
export const wallsOf = (w: World): readonly [number, number] => (w.room.scene === 2 ? [ARENA.from + 8, ARENA.to] : [0, w.room.width]);

const near = (f: Foe, a: Hero, b: Hero): number => Math.abs(a.x - f.x) - Math.abs(b.x - f.x);
/** Somebody who thinks a shelf is a good place to stay. */
export const onShelf = (w: World, f: Foe): Hero | undefined =>
  w.heroes.filter((h) => h.on && h.act !== ACT.down && h.y < f.y - 30 && Math.abs(h.x - f.x) < 420).sort((a, b) => near(f, a, b))[0];

/** How long it breathes in, and when the door snaps. */
export const BREATH = { in: 78, out: 100 } as const;

/** The whole room leans toward its mouth, shelves too. Duck and you hold on. */
export function pull(w: World, f: Foe, speed: number): void {
  const [from, to] = wallsOf(w);
  for (const h of w.heroes) {
    const ahead = (h.x - f.x) * f.face;
    if (!h.on || h.act === ACT.down || h.act === ACT.ledge || h.act === ACT.signature || (h.crouch && h.grounded) || ahead < 24) continue;
    h.x = Math.max(from + 10, Math.min(to - 10, h.x - f.face * speed));
  }
  // a pot that was knocked off its hook goes in, and that is one thing too many
  for (const p of w.foes) {
    if (p.kind !== FOE.pot || p.rest < 100) continue;
    p.rest = 145;
    p.vx = toward(p.vx, Math.sign(f.x - p.x) * 7, 0.8);
    if (Math.abs(p.x - f.x) > 46) continue;
    p.rest = 2;
    go(f, MODE.dazed);
    w.emit('gulp', f.x + f.face * 20, f.y - 40, -1, 4);
    w.emit('choke', f.x, f.y - 50, -1);
    return;
  }
}

/** Breathes in, then the door snaps shut. Who is inside gets a full wash and a free flight. True when it is over. */
export function breathe(w: World, f: Foe): boolean {
  if (f.t < BREATH.in) {
    if (f.t % 20 === 1) w.emit('breath', f.x + f.face * 60, f.y - 40, -1, 0, f.face);
    pull(w, f, w.tune.washer.pull);
  } else if (f.t === BREATH.in) {
    w.emit('doorsnap', f.x + f.face * 40, f.y - 30, -1, 0, f.face);
    w.heroes.forEach((h, i) => {
      const ahead = (h.x - f.x) * f.face;
      if (h.on && ahead > 0 && ahead < 62 + (HERO_SIZE[h.kind]?.half ?? 9) && h.y > f.y - 58) spit(w, f, h, i);
    });
  }
  return f.t > BREATH.out;
}

function spit(w: World, f: Foe, h: Hero, i: number): void {
  if (!hurtHero(w, i, w.tune.washer.swallow, f.face, false, f.kind) || h.act === ACT.down) return;
  Object.assign(h, { vx: f.face * pps(420), vy: -5.5, grounded: 0 });
}

/** Where the forks go: a fan of five, with whoever is on a shelf in the middle of it. Angles from its mouth. */
export function fanOf(w: World, f: Foe): readonly number[] {
  const h = onShelf(w, f);
  const [x, y] = mouthOf(f);
  const aim = h ? Math.atan2(h.y - 20 - y, h.x - x) : f.face > 0 ? -0.7 : -Math.PI + 0.7;
  return [-2, -1, 0, 1, 2].map((n) => aim + n * 0.2);
}
export const mouthOf = (f: Foe): readonly [number, number] => [f.x + f.face * 26, f.y - 40];

/** Two fans, the second one after you moved. */
export function fork(w: World, f: Foe): boolean {
  if (f.t === 2 || f.t === 40) {
    const [x, y] = mouthOf(f);
    for (const a of fanOf(w, f)) launch(w, { kind: MISSILE.fork, from: f.id, x, y, vx: Math.cos(a) * 5.4, vy: Math.sin(a) * 5.4 });
    w.emit('forks', x, y, -1, 0, f.face);
  }
  return f.t > 60;
}

const HOP = 78;
const LAPS = 3;
/** Spin cycle: across the room in big hops, wall to wall. Run under it. Then it is dizzy, with its door open. */
export function spin(w: World, f: Foe): boolean {
  const [from, to] = wallsOf(w);
  const half = 44;
  if (f.t === 1) f.hits = 0;
  f.vx = f.face * 4.2;
  const wall = f.face > 0 ? f.x > to - half - 4 : f.x < from + half + 4;
  if (wall) {
    f.face *= -1;
    f.vx = f.face * 4.2;
    f.hits++;
    w.emit('slam', f.x - f.face * 34, FLOOR - 30, -1, 2);
    if (f.hits >= LAPS) {
      Object.assign(f, { vx: 0 });
      go(f, MODE.dazed);
      w.emit('choke', f.x, f.y - 50, -1);
      return false;
    }
  }
  if (f.grounded) {
    if (f.t > 3) w.emit('slam', f.x, f.y, -1, 1);
    Object.assign(f, { vy: -Math.sqrt(2 * FOE_GRAVITY * HOP), grounded: 0 });
  }
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && Math.abs(h.x - f.x) < 38 && h.y > f.y - 76 && h.y - heroHigh(w, h) < f.y - 8)
      hurtHero(w, i, w.tune.washer.spin, f.face, false, f.kind);
  });
  return f.t > 600;
}
