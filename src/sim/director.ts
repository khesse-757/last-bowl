import { alive, isBoss } from './combat';
import { spawnFoe } from './enemies';
import { newHero } from './hero';
import { BTN } from './input';
import { offerToppings } from './pickups';
import { FLOOR } from './rooms';
import { helped } from './special';
import { statsOf } from './stats';
import { ACT, FOE, PHASE, PICKUP, TOPPING, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Five waves make a loop. The fifth is the big cheese. Each loop comes back harder. */
export function waveList(wave: number, crew: number): number[] {
  const loop = Math.floor((wave - 1) / 5);
  const extra = loop * 2 + (crew - 1) * 2;
  const socks = (n: number) => Array.from({ length: n + extra }, () => FOE.sock as number);
  const { cologne, cheese } = FOE;
  switch ((wave - 1) % 5) {
    case 0:
      return socks(6);
    case 1:
      return [...socks(3), cologne, ...socks(3), cologne, ...(crew > 2 ? [cologne] : [])];
    case 2:
      return [cologne, ...socks(4), cologne, ...socks(4), cologne];
    case 3:
      return [cologne, ...socks(4), cologne, cologne, ...socks(5), cologne, ...(loop || crew > 2 ? [cologne] : [])];
    default:
      return [cheese, ...Array.from({ length: loop + 2 + Math.floor(crew / 2) }, () => FOE.sock as number)];
  }
}

const sectionStart = (wave: number): number => wave - [0, 1, 0, 1, 0][(wave - 1) % 5]!;

export function startRoom(w: World): void {
  const { room, run } = w;
  w.foes = [];
  w.shots = [];
  w.zones = [];
  w.pickups = [];
  w.heroes.forEach((h, i) => Object.assign(h, newHero(h.on ? h.kind : -1, w.tune), { x: room.start - i * 26, y: FLOOR }));
  Object.assign(run, {
    t: 0,
    wave: 0,
    spawned: 0,
    picked: 0,
    kills: 0,
    lives: w.tune.down.lives,
    linkMask: 0,
    linkT: 0,
    bigT: 0,
    phase: PHASE.practice,
  });
  if (!room.practice) return toWave(w, 1);
  if (room.name === 'kitchen') spawnFoe(w, FOE.dummy, room.start + 130, FLOOR);
  else {
    const spots = [
      [TOPPING.chili, 334, 104],
      [TOPPING.egg, 487, 58],
      [TOPPING.garlic, 638, 104],
    ] as const;
    for (const [sub, x, y] of spots) w.pickups.push({ id: w.id(), kind: PICKUP.topping, sub, x, y, vx: 0, vy: 0, t: 0, life: 60000 });
  }
}

function toWave(w: World, wave: number): void {
  Object.assign(w.run, { wave, phase: PHASE.ready, t: 0, spawned: 0, spawnT: 0, picked: 0, bestWave: Math.max(w.run.bestWave, wave) });
  w.emit('wave', middle(w), 80, -1, wave);
}

export function middle(w: World): number {
  const crew = w.heroes.filter((h) => h.on);
  return crew.reduce((n, h) => n + h.x, 0) / Math.max(1, crew.length);
}

/** `pressed` holds only the buttons that went down on this step, so a held button never skips a screen. */
export function stepDirector(w: World, pressed: readonly number[]): void {
  const { run } = w;
  run.t++;
  stepDown(w);
  if (run.phase === PHASE.practice) practice(w);
  else if (run.phase === PHASE.ready && run.t > 90) Object.assign(run, { phase: PHASE.fight, t: 0 });
  else if (run.phase === PHASE.fight) fight(w);
  else if (run.phase === PHASE.pick) pick(w);
  else if (run.phase === PHASE.over && run.t > 60 && pressed.some((b) => b & (BTN.jump | BTN.smash))) {
    startRoom(w);
    w.emit('restart', 0, 0);
  }
}

/** Practice rooms keep a few sparring partners around. */
function practice(w: World): void {
  const flat = w.room.name === 'kitchen';
  const wanted = flat ? 2 : 3;
  if (w.run.t % 200 !== (flat ? 199 : 60)) return;
  const live = w.foes.filter((f) => f.kind !== FOE.dummy).length;
  if (live >= wanted) return;
  const side = middle(w) > w.room.width / 2 ? 12 : w.room.width - 12;
  const cologne = !flat && !w.foes.some((f) => f.kind === FOE.cologne) && w.run.kills % 3 === 2;
  spawnFoe(w, cologne ? FOE.cologne : FOE.sock, side, FLOOR);
}

function fight(w: World): void {
  const { run } = w;
  const list = waveList(run.wave, w.crew);
  const live = w.foes.filter(alive);
  if (run.spawned < list.length) {
    if (run.spawnT-- > 0 || live.length >= 5 + w.crew * 2) return;
    run.spawnT = steps(w.tune.waves.spawnMs);
    const side = w.rng.next() < 0.5 ? -1 : 1;
    let x = middle(w) + side * 345;
    // near the end of the street everyone comes from the open side
    if (x < 10 || x > w.room.width - 10) x = middle(w) - side * 345;
    const kind = list[run.spawned++] ?? FOE.sock;
    const f = spawnFoe(w, kind, Math.max(12, Math.min(w.room.width - 12, x)), FLOOR);
    const loop = Math.floor((run.wave - 1) / 5);
    const friends = w.crew - 1;
    const { healthPerLoop, speedPerLoop, healthPerFriend, bossPerFriend } = w.tune.waves;
    f.max = f.hp = f.max * (1 + loop * healthPerLoop) * (1 + friends * (isBoss(f) ? bossPerFriend : healthPerFriend));
    f.speed = 1 + loop * speedPerLoop;
    return;
  }
  if (w.foes.length) return;
  const boss = run.wave % 5 === 0;
  if (boss) w.emit('cleared', middle(w), 80, -1, run.wave);
  if (boss || run.wave % 5 === 2 || run.wave % 5 === 4) {
    Object.assign(run, { phase: PHASE.pick, t: 0, picked: 0 });
    // everybody gets to choose, so whoever is still sitting down gets up first
    w.heroes.forEach((h, i) => h.on && h.act === ACT.down && standUp(w, i, 'getup'));
    offerToppings(w, middle(w), FLOOR - 86, steps(w.tune.toppings.pickMs));
    w.emit('pick', middle(w), 80);
  } else toWave(w, run.wave + 1);
}

function pick(w: World): void {
  const { run } = w;
  const waiting = w.heroes.some((h, i) => h.on && h.act !== ACT.down && !(run.picked & (1 << i)));
  if (waiting && run.t < steps(w.tune.toppings.pickMs)) return;
  if (waiting || run.t > 30) {
    w.pickups = w.pickups.filter((p) => p.kind !== PICKUP.topping);
    // the next section starts with a fresh get up
    for (const h of w.heroes) h.usedUp = 0;
    toWave(w, run.wave + 1);
  }
}

/** Sitting on the ground seeing stars: friends help you up, and alone you get one free try per section. */
function stepDown(w: World): void {
  const t = w.tune.down;
  const crew = w.heroes.filter((h) => h.on);
  const standing = crew.filter((h) => h.act !== ACT.down);
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act !== ACT.down) return;
    const near = (o: Hero) => standing.includes(o) && Math.hypot(o.x - h.x, o.y - h.y) < t.reach;
    h.revive = standing.some(near) ? h.revive + 1 : Math.max(0, h.revive - 2);
    if (h.revive >= steps(t.reviveMs)) {
      w.heroes.forEach((o, n) => near(o) && helped(w, n, i, 'revive'));
      standUp(w, i, 'revived');
    } else if (h.t >= steps(t.getUpMs) && (w.room.practice || (crew.length === 1 && !h.usedUp))) {
      h.usedUp = 1;
      standUp(w, i, 'getup');
    }
  });
  if (w.room.practice || w.run.phase === PHASE.over || crew.some((h) => h.act !== ACT.down)) return;
  if (crew.length === 1 && !crew[0]?.usedUp) return;
  if (crew.some((h) => h.t < steps(t.getUpMs))) return;
  if (crew.length === 1 && --w.run.lives <= 0) {
    Object.assign(w.run, { phase: PHASE.over, t: 0, lives: 0 });
    w.emit('over', middle(w), 80, -1, w.run.wave);
    return;
  }
  restartSection(w);
}

function standUp(w: World, i: number, how: 'revived' | 'getup'): void {
  const h = w.heroes[i];
  if (!h) return;
  Object.assign(h, { act: ACT.getUp, t: 0, revive: 0, safe: 110, hp: statsOf(w.tune, h.kind).health * w.tune.down.healthBack });
  w.emit(how, h.x, h.y - 24, i);
}

function restartSection(w: World): void {
  w.foes = [];
  w.shots = [];
  w.zones = [];
  w.pickups = [];
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    const { chili, egg, garlic, kind, special } = h;
    Object.assign(h, newHero(kind, w.tune), {
      x: w.room.start - i * 26,
      y: FLOOR,
      chili,
      egg,
      garlic,
      special,
      eggReady: egg ? 1 : 0,
      safe: 90,
    });
  });
  Object.assign(w.run, { linkMask: 0, linkT: 0, bigT: 0 });
  w.emit('restart', 0, 0);
  toWave(w, sectionStart(w.run.wave));
}
