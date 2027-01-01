import { addCakes, isRobot, outNow } from '../bowls';
import { FOE_SIZE } from '../body';
import { alive, hurtHero } from '../combat';
import { standUp } from '../director';
import { spawnFoe } from '../enemies';
import { touches } from '../enemies/sock';
import { FLOOR } from '../rooms';
import { ACT, CAUSE, FOE, MODE, PICKUP, type Foe } from '../state';
import type { World } from '../world';
import { finish, type Scene } from './kit';

/** Steps it lasts, and how long a combo lives without a hit. */
export const STORM_TIME = 60 * 60;
export const COMBO_LIVES = 100;
/** When the gong goes, and something new comes with it: red ones, cans, more of it all, and the last ten seconds. */
export const GONGS = [900, 1800, 2700, 3000] as const;
export const stageOf = (w: World): number => (w.run.part ? 0 : GONGS.filter((t) => w.run.partT >= t).length);
/** What a sock is, in `tag`. */
export const SOCK = { plain: 0, red: 1, gold: 2 } as const;
/** How it went, in `run.part`. */
export const STORM = { on: 0, won: 1, lost: 2 } as const;
/** A combo multiplies everything. */
export const timesOf = (combo: number): number => 1 + Math.min(9, Math.floor(combo / 10));
/** A moment for the explosion. */
const AFTER = 130;
const GOLDS: readonly number[] = [520, 1300, 2150, 2850, 3250];
const FOODS: readonly number[] = [1150, 2050, 2950];

/** Where they come from: both ends of the street, out of the sky, and up from the street itself. */
const EVERYWHERE = [
  { x: 14, y: FLOOR - 20, vx: 3, vy: -3 },
  { x: 626, y: FLOOR - 20, vx: -3, vy: -3 },
  { x: 160, y: 20, vx: 0.6, vy: 1 },
  { x: 480, y: 20, vx: -0.6, vy: 1 },
  { x: 320, y: 10, vx: 0, vy: 1 },
  { x: 230, y: FLOOR - 4, vx: -1, vy: -7 },
  { x: 410, y: FLOOR - 4, vx: 1, vy: -7 },
] as const;

/** `a` is the combo right now, `b` how long it still lives, `c` the biggest one, `d` the score. */
export const storm: Scene = {
  start(w) {
    for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 100, special: Math.max(h.special, 60) });
    w.emit('storm', 320, 100, -1, 0);
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      // everybody is on his feet again for what comes next
      if (run.partT === AFTER - 50) w.heroes.forEach((h, i) => h.on && h.act === ACT.down && standUp(w, i, 'getup'));
      if (run.partT > AFTER) finish(w);
      return;
    }
    for (const h of w.heroes) if (h.on) h.gas = Math.max(h.gas, 40);
    count(w);
    if (outNow(w)) return lost(w);
    const gong = GONGS.indexOf(run.partT as 900);
    if (gong >= 0) w.emit('gong', 320, 60, -1, 10 + gong);
    crowd(w);
    if (GOLDS.includes(run.partT)) golden(w);
    if (FOODS.includes(run.partT))
      w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: w.rng.int(0, 3), x: thick(w), y: 10, vx: 0, vy: 0, t: 0, life: 420 });
    if (run.partT >= STORM_TIME) laundry(w);
  },
  brain(w, f) {
    if (f.kind !== FOE.sock || !f.tag || f.mode === MODE.thrown || f.mode === MODE.stunned) return false;
    if (f.tag === SOCK.gold) runs(w, f);
    else dives(w, f);
    return true;
  },
  killed(w, f, who) {
    if (f.tag !== SOCK.gold || who < 0) return;
    score(w, w.tune.storm.gold);
    addCakes(w, who, 10);
    w.emit('golden', f.x, f.y - 16, who, w.tune.storm.gold * timesOf(w.run.a));
  },
  guide: () => null,
  far: (w) => (w.run.part ? 1 : w.run.partT / STORM_TIME),
};

/** More and more of them, and more with friends. */
function crowd(w: World): void {
  const { partT } = w.run;
  const t = w.tune.storm;
  const stage = stageOf(w);
  const most = (t.most[stage] ?? 9) + (w.crew - 1) * 3;
  if (partT < 50 || partT % (t.every[stage] ?? 12)) return;
  const d = EVERYWHERE[w.rng.int(0, EVERYWHERE.length - 1)] ?? EVERYWHERE[0];
  const roll = w.rng.next();
  const many = (kind: number, tag: number) => w.foes.filter((f) => f.kind === kind && f.tag === tag && alive(f)).length;
  const wild = stage > 3 ? 2 : 1;
  if (stage > 1 && roll < 0.14 && w.foes.filter((f) => f.kind === FOE.can).length < wild) {
    Object.assign(spawnFoe(w, FOE.can, d.x < 320 ? 20 : 620, FLOOR), { face: d.x < 320 ? 1 : -1 });
    return;
  }
  const red = stage > 0 && roll > 0.72 && many(FOE.sock, SOCK.red) < wild + (w.crew > 2 ? 1 : 0);
  // the special ones always find a place
  if (!red && w.foes.filter(alive).length >= most) return;
  const f = spawnFoe(w, FOE.sock, d.x, red ? 98 : d.y);
  Object.assign(f, { hp: 16, max: 16, vx: d.vx * (0.7 + w.rng.next() * 0.6), vy: d.vy, grounded: 0, face: Math.sign(d.vx) || 1 });
  if (red) Object.assign(f, { tag: SOCK.red, mode: MODE.warn, t: 0, vx: 0, vy: 0, grounded: 0, x: Math.max(60, Math.min(580, d.x)) });
}

/** Where most of them are right now. That is where the good things go. */
function thick(w: World): number {
  const near = (x: number) => w.foes.filter((f) => alive(f) && f.tag !== SOCK.gold && Math.abs(f.x - x) < 70).length;
  return w.foes.reduce((best, f) => (near(f.x) > near(best) ? f.x : best), 320);
}

/** Hangs in the air and glows, shows where it will land, and then it comes down. After that it is dizzy. `rest` is where to. */
function dives(w: World, f: Foe): void {
  const t = w.tune.storm;
  if (f.mode === MODE.warn) {
    f.grounded = 0;
    // low enough to be seen under the bars of a phone
    f.y = Math.min(114, f.y + 0.6);
    const h = w.heroes[w.nearestHero(f.x, f.y)];
    // it stops aiming well before it moves
    if (h && f.t < t.aims) f.rest = h.x;
    f.face = Math.sign(f.rest - f.x) || f.face;
    if (f.t === 2) w.emit('warn', f.x, f.y - 26);
    if (f.t < t.winds) return;
    Object.assign(f, { mode: MODE.act, t: 0, vx: (f.rest - f.x) / t.falls, vy: (FLOOR - f.y) / t.falls });
    return w.emit('hop', f.x, f.y, -1, 1);
  }
  if (f.mode === MODE.act) {
    f.x += f.vx;
    f.y = Math.min(FLOOR, f.y + f.vy);
    w.heroes.forEach(
      (h, i) => h.on && h.act !== ACT.down && touches(w, f, h) && hurtHero(w, i, t.dive, Math.sign(f.vx) || 1, false, CAUSE.bag),
    );
    if (f.y < FLOOR) return;
    Object.assign(f, { mode: MODE.dazed, t: 0, vx: 0, vy: 0, grounded: 1 });
    return w.emit('land', f.x, f.y);
  }
  if (f.mode === MODE.dazed && f.t > t.dizzy) Object.assign(f, { mode: MODE.calm, t: 0, tag: SOCK.plain, rest: 20 });
}

function golden(w: World): void {
  const x = thick(w) > 320 ? 20 : 620;
  Object.assign(spawnFoe(w, FOE.sock, x, FLOOR), { tag: SOCK.gold, hp: 1, max: 1, mode: MODE.calm, t: 0, rest: 0 });
  w.emit('goldsock', x, FLOOR - 20);
}

/** Never fights. Hops to wherever it is worst, and is gone again after a while. */
function runs(w: World, f: Foe): void {
  const leaves = f.t > w.tune.storm.goldStays;
  const to = leaves ? (f.x < 320 ? -40 : 680) : thick(w);
  const half = FOE_SIZE[FOE.sock]?.half ?? 9;
  f.y += f.vy;
  f.vy += 0.3;
  if (f.y >= FLOOR) {
    Object.assign(f, { y: FLOOR, vy: -3.6, grounded: 0 });
    f.face = Math.sign(to - f.x) || 1;
    f.vx = f.face * (Math.abs(to - f.x) < 12 ? 0.6 : 2.5);
  }
  f.x += f.vx;
  if (leaves && (f.x < -half || f.x > w.room.width + half)) w.foes = w.foes.filter((o) => o !== f);
}

const score = (w: World, points: number): void => void (w.run.d += points * timesOf(w.run.a));

/** Every hit pays, and every tenth one shakes the street. Being hit breaks it all. */
function count(w: World): void {
  const { run } = w;
  if (run.b > 0 && --run.b === 0) run.a = 0;
  for (const e of [...w.events]) {
    if ((e.type === 'hurt' || e.type === 'cling') && e.who >= 0 && !isRobot(w, e.who) && run.a) {
      if (run.a > 4) w.emit('broke', e.x, e.y, e.who, run.a);
      run.a = run.b = 0;
    }
    if (e.type !== 'hit' || e.who < 0) continue;
    run.a++;
    run.b = COMBO_LIVES;
    run.c = Math.max(run.c, run.a);
    score(w, 10);
    addCakes(w, e.who, 1);
    w.emit('cake', e.x, e.y, e.who, 1);
    if (run.a % 10 === 0) {
      w.emit('storm', e.x, e.y, e.who, run.a);
      w.emit('shake', e.x, e.y, e.who, Math.min(9, 2 + run.a / 25), 0);
    }
  }
}

/** Everybody is down. What you have is yours, and the big bonus is gone. */
function lost(w: World): void {
  Object.assign(w.run, { part: STORM.lost, partT: 0, a: 0, b: 0 });
  for (const f of w.foes) w.emit('poof', f.x, f.y - 14);
  w.foes = [];
  w.emit('stormout', 320, 120, -1, w.run.d);
}

/** You made it. All of it goes up at once, and everything counts double. */
function laundry(w: World): void {
  const { c, d } = w.run;
  Object.assign(w.run, { part: STORM.won, partT: 0, c, d: d * 2 });
  const { x } = w.heroes.find((h) => h.on) ?? { x: 320 };
  w.emit('laundry', 320, 150, -1, c);
  w.emit('bigone', x, 180, -1, 9);
  for (let n = w.foes.length; n < 34; n++) spawnFoe(w, FOE.sock, 40 + ((n * 97) % 560), 60 + ((n * 53) % 160));
  w.foes.forEach((f, n) =>
    Object.assign(f, { mode: MODE.dying, tag: 0, t: 0, grounded: 0, vx: ((n * 37) % 13) - 6, vy: -5 - ((n * 29) % 7) }),
  );
}
