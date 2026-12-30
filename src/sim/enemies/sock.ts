import { FOE_SIZE, HERO_SIZE, heroHigh, toward } from '../body';
import { hurtHero } from '../combat';
import { MODE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import { mayAttack } from '../turns';
import type { World } from '../world';
import { FOE_GRAVITY } from './index';

/** Little hops to get close, a crouch as a warning, then one big hop that hangs on. */
export function sock(w: World, f: Foe, hero: Hero, slot: number, pace: number): void {
  const t = w.tune.sock;
  const dx = hero.x - f.x;
  // in the journey nobody is safe just because he is far away or floats. On the old street they play as they always did
  const keen = !!w.room.scene;
  if (f.mode === MODE.cling) return cling(w, f);
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, 0, 0.2);
    if (f.t < steps(t.warnMs) / Math.min(1, pace)) return;
    leap(
      f,
      keen ? Math.max(t.hopHeight, Math.min(t.skyHeight, f.y - hero.y + 14)) : t.hopHeight,
      Math.sign(dx) || 1,
      t.hopSpeed * pace * Math.min(1.25, 0.45 + Math.abs(dx) / 110),
    );
    f.mode = MODE.act;
    f.t = 0;
    w.emit('hop', f.x, f.y, -1, 1);
    return;
  }
  if (f.mode === MODE.act) {
    if (touches(w, f, hero)) return grab(w, f, slot);
    if (f.grounded && f.t > 3) {
      f.mode = MODE.calm;
      f.t = 0;
      f.rest = steps(t.restMs) + w.rng.int(0, 30);
    }
    return;
  }
  if (!f.grounded) return;
  f.vx = toward(f.vx, 0, 0.16);
  f.face = Math.sign(dx) || f.face;
  if (Math.abs(dx) < 105 && Math.abs(hero.y - f.y) < (keen ? t.skyHeight : 70) && f.rest <= 0 && mayAttack(w)) {
    f.mode = MODE.warn;
    f.t = 0;
    w.emit('warn', f.x, f.y - 30);
  } else if (f.t % 26 === 0) {
    // keep a small distance while waiting for a turn
    const away = Math.abs(dx) < 46 ? -1 : 1;
    // in a house with floors they jump up one to get to you
    // whoever shoots from far away gets company sooner
    const hurry = keen && Math.abs(dx) > 120 ? t.farHurry : 1;
    leap(f, w.room.platforms.length && hero.y < f.y - 30 ? 64 : 9 * hurry, f.face * away, t.hopSpeed * 0.72 * pace * hurry);
  }
}

function leap(f: Foe, height: number, dir: number, speed: number): void {
  f.vy = -Math.sqrt(2 * FOE_GRAVITY * height);
  f.vx = dir * pps(speed);
  f.face = dir;
  f.grounded = 0;
}

export function touches(w: World, f: Foe, h: Hero): boolean {
  const a = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
  const b = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
  return Math.abs(f.x - h.x) < a.half + b.half - 2 && f.y > h.y - heroHigh(w, h) + 4 && f.y - a.high < h.y - 4;
}

function grab(w: World, f: Foe, slot: number): void {
  const riders = w.foes.filter((o) => o.cling === slot + 1).length;
  if (!hurtHero(w, slot, w.tune.sock.bite, Math.sign(f.vx) || 1, true, f.kind) || (w.heroes[slot]?.safe ?? 0) > 0 || riders >= 2) {
    f.mode = MODE.stunned;
    f.stun = 24;
    f.vx *= -0.6;
    return;
  }
  f.mode = MODE.cling;
  f.cling = slot + 1;
  f.t = 0;
  f.hits = 0;
  w.emit('cling', f.x, f.y - 10, slot);
}

/** Rides along and nibbles until time runs out, a swing connects, or somebody farts. */
function cling(w: World, f: Foe): void {
  const slot = f.cling - 1;
  const h = w.heroes[slot];
  const t = w.tune.sock;
  if (!h || !f.cling || f.t > steps(t.clingMs)) {
    f.cling = 0;
    f.mode = MODE.stunned;
    f.stun = 30;
    f.vx = (f.id % 2 ? 1 : -1) * 1.5;
    f.vy = -2.5;
    f.grounded = 0;
    return;
  }
  const side = f.id % 2 ? 1 : -1;
  f.x = h.x + side * ((HERO_SIZE[h.kind] ?? HERO_SIZE[3]).half - 1);
  f.y = h.y - 12 - (f.id % 3) * 5;
  f.face = -side;
  if (f.t % 34 === 0) hurtHero(w, slot, t.clingBite, side, true, f.kind);
}
