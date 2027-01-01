import { addCakes, isRobot } from '../bowls';
import { FOE_SIZE, HERO_SIZE, heroHigh } from '../body';
import { alive } from '../combat';
import { spawnFoe } from '../enemies';
import { FLOOR } from '../rooms';
import { statsOf } from '../stats';
import { ACT, AIR, FOE, MODE, ZONE, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { finish, thing, things, zone, type Goal, type Scene } from './kit';

/**
 * Rooftop Rush: ninety seconds that only ever go down, three falls, and roofs that do not hold for long.
 * A lantern wants somebody to come and get it. Whatever is thrown at one only makes it swing.
 */
export const RUSH_TIME = 90 * 60;
/** Falls the crew has. Every friend brings one more. */
export const fallsOf = (w: World): number => 2 + Math.max(1, people(w));
/** How long a chain waits for the next lantern. */
export const CHAIN_LIVES = 150;
/** The same medals as the machine shows. */
export const RUSH_MEDALS = [3000, 10000, 25000] as const;
const AFTER = 150;
/** How long a lantern stays before it drifts away, at first and at the end, and when it begins to blink. */
export const STAYS = [480, 260] as const;
export const BLINKS = 110;
/** A roof: how long it holds somebody, and when it is back. The later it gets, the worse they are. */
export const ROOF = 24;
export const GIVES = [150, 70] as const;
const BACK = 190;
const ROOFS = [[66, 184, 84], [200, 184, 100], [334, 142, 96], [487, 184, 100], [487, 112, 76], [638, 142, 96], [772, 184, 100], [898, 184, 84]] as const; // prettier-ignore
/** How a run ends. */
export const OVER = { time: 1, fell: 2 } as const;

/** Over the roofs and between them. Never lower than a jump, never higher than a boost from the highest one. */
export const SPOTS = [
  { x: 110, y: 152 }, { x: 200, y: 132 }, { x: 268, y: 108 }, { x: 334, y: 100 }, { x: 408, y: 128 }, { x: 487, y: 100 }, { x: 487, y: 166 },
  { x: 564, y: 116 }, { x: 638, y: 100 }, { x: 706, y: 124 }, { x: 772, y: 140 }, { x: 850, y: 152 }, { x: 60, y: 120 }, { x: 900, y: 118 },
] as const; // prettier-ignore

/** More of them for more friends, and a new one comes sooner. */
const most = (w: World): number => 3 + w.crew;
/** How far into the run it is, 0 to 1, and a number that changes with it. */
const late = (w: World, [from, to]: readonly [number, number]): number =>
  Math.round(from + (to - from) * Math.min(1, w.run.partT / RUSH_TIME));
export const staysOf = (w: World): number => late(w, STAYS);
export const givesOf = (w: World): number => late(w, GIVES);
const people = (w: World): number => w.heroes.filter((h, i) => h.on && !isRobot(w, i)).length;
export const payOf = (chain: number): number => 100 * Math.min(10, chain);

/** `mark` counts the falls, `a` is the chain, `b` the steps left on the clock, `c` the longest chain, `d` the score, `spawnT` how long the chain still waits. */
export const rush: Scene = {
  start(w) {
    Object.assign(w.run, { b: RUSH_TIME, spawnT: 0, mark: 0 });
    for (const [x, y, wide] of ROOFS) zone(w, ZONE.plat, x, y, wide, wide, { owner: ROOF });
    for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 100, y: 184, homeY: 184 });
    for (const n of [4, 2, 3]) hang(w, n);
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      if (run.partT > AFTER) finish(w);
      return;
    }
    if (run.spawnT > 0 && --run.spawnT === 0) run.a = 0;
    roofs(w);
    w.heroes.forEach((h, i) => h.on && runner(w, h, i));
    if (run.part) return;
    for (const e of w.events) if (e.type === 'hurt' && e.who >= 0 && !isRobot(w, e.who)) run.a = run.spawnT = 0;
    for (const e of [...w.events]) if (e.type === 'kill' && e.who >= 0) run.d += 50;
    // whoever lands in the soup down there is gone
    for (const f of w.foes) if (f.kind < FOE.lever && f.y >= FLOOR && f.grounded) w.emit('splash', f.x, f.y);
    w.foes = w.foes.filter((f) => f.kind >= FOE.lever || f.y < FLOOR || !f.grounded);
    lanterns(w);
    if (run.partT % 420 === 300) company(w);
    if (--run.b <= 0) over(w, OVER.time);
  },
  brain(w, f) {
    if (f.kind !== FOE.lantern) return false;
    const spot = SPOTS[f.tag] ?? SPOTS[0];
    const gone = Math.max(0, f.t - staysOf(w));
    // they get restless
    f.x = spot.x + Math.sin(f.t * 0.03 + f.tag) * late(w, [5, 26]) + Math.sin(f.t * 0.5) * f.rest * 0.4;
    if (f.rest > 0) f.rest--;
    f.y = spot.y + Math.sin(f.t * 0.06 + f.tag) * 4 - gone * 1.4;
    return true;
  },
  guide: (w, i) => {
    const h = w.heroes[i] as Hero;
    const far = (f: Foe) => Math.abs(f.x - h.x) + Math.abs(f.y - h.y) * 1.2;
    const f = things(w, FOE.lantern).sort((a, b) => far(a) - far(b))[0];
    return f && !w.run.part ? ({ x: f.x, y: f.y + 24, hurry: true, fart: true } satisfies Goal) : null;
  },
  /** Cards, balls and bricks are for other people. */
  soak: (_w, f) => (f.kind === FOE.lantern ? 0 : 1),
  far: (w) => (w.run.part ? 1 : Math.max(0, 1 - w.run.b / RUSH_TIME)),
};

function over(w: World, how: number): void {
  Object.assign(w.run, { part: how, partT: 0, b: Math.max(0, w.run.b) });
  for (const f of w.foes) w.emit('poof', f.x, f.y - 14);
  w.foes = [];
  if (how === OVER.time) w.emit('storm', 480, 100, -1, w.run.c);
}

/** They shake, they go, and after a while there is a new one. */
function roofs(w: World): void {
  const holds = givesOf(w);
  for (const z of w.zones) {
    if (z.owner !== ROOF || z.kind !== ZONE.plat) continue;
    const hangs = (h: Hero): boolean => h.act === ACT.ledge && Math.abs(h.ledgeY - z.y) < 2 && Math.abs(h.x - z.x) < z.h / 2 + 30;
    const on = w.heroes.filter((h) => h.on && (hangs(h) || (h.grounded && Math.abs(h.y - z.y) < 1.5 && Math.abs(h.x - z.x) < z.h / 2 + 6)));
    const stood = on.length > 0;
    if (z.w > 0) {
      // whoever leaves in time gets to come back later
      z.hp = stood ? z.hp + 1 : Math.max(0, z.hp - 0.5);
      if (z.hp === 30) w.emit('crumble', z.x, z.y);
      if (z.hp < holds) continue;
      // whoever hangs on it goes with it
      for (const h of on) if (h.act === ACT.ledge) Object.assign(h, { act: ACT.free, t: 0, grabT: 30 });
      Object.assign(z, { w: -40, hp: 1 });
      w.emit('crumbled', z.x, z.y);
    } else if (++z.hp > BACK) Object.assign(z, { w: z.h, hp: 0 });
  }
}

/** Nobody is beaten up here, but whoever falls, falls. */
function runner(w: World, h: Hero, i: number): void {
  const { run } = w;
  h.hp = statsOf(w.tune, h.kind).health;
  if (h.grounded) h.gas = Math.max(h.gas, 70);
  if (h.y < FLOOR || !h.grounded) return;
  w.emit('splash', h.x, FLOOR, i);
  // back in from above, over the nearest roof that is still there
  const far = (z: Zone) => Math.abs(z.x - h.x);
  const roof = w.zones.filter((z) => z.owner === ROOF && z.w > 0).sort((a, b) => far(a) - far(b))[0];
  if (roof) roof.hp = 0;
  Object.assign(h, {
    x: roof?.x ?? 200,
    y: 40,
    vx: 0,
    vy: 0,
    grounded: 0,
    airUsed: 0,
    gas: 100,
    fly: 0,
    crouch: 0,
    act: 0,
    t: 0,
    safe: 90,
  });
  w.emit('tumble', h.x, 90, i);
  if (isRobot(w, i)) return;
  Object.assign(run, { a: 0, spawnT: 0, mark: run.mark + 1 });
  if (run.mark >= fallsOf(w)) over(w, OVER.fell);
}

function lanterns(w: World): void {
  for (const f of things(w, FOE.lantern)) {
    const { half } = FOE_SIZE[f.kind] ?? { half: 10 };
    const by = w.heroes.findIndex((h) => {
      if (!h.on) return false;
      const wide = half + (HERO_SIZE[h.kind]?.half ?? 9) + 3;
      return Math.abs(h.x - f.x) < wide && h.y > f.y - 30 && h.y - heroHigh(w, h) < f.y + 2;
    });
    if (by >= 0) pop(w, f, by);
    else if (w.events.some((e) => e.type === 'hit' && e.who >= 0 && Math.abs(e.x - f.x) < 24 && Math.abs(e.y - f.y) < 50)) f.rest = 30;
  }
  // too late for that one
  w.foes = w.foes.filter((f) => f.kind !== FOE.lantern || (f.y > -30 && f.mode !== MODE.dying));
  const here = things(w, FOE.lantern);
  if (w.run.partT % Math.max(24, 52 - w.crew * 6) || here.length >= most(w)) return;
  const free = SPOTS.map((_, n) => n).filter(
    (n) => !here.some((f) => f.tag === n) && !w.heroes.some((h) => h.on && Math.hypot(h.x - SPOTS[n]!.x, h.y - 20 - SPOTS[n]!.y) < 60),
  );
  if (free.length) hang(w, free[w.rng.int(0, free.length - 1)]!);
}

function pop(w: World, f: Foe, who: number): void {
  const { run } = w;
  const h = w.heroes[who];
  f.mode = MODE.dying;
  run.a++;
  run.c = Math.max(run.c, run.a);
  run.spawnT = CHAIN_LIVES;
  run.d += payOf(run.a);
  // the next fart is on the house, so a good chain never has to land
  if (h) Object.assign(h, { airUsed: h.airUsed & ~(AIR.boost | AIR.free), gas: Math.min(100, h.gas + 34) });
  addCakes(w, who, 1);
  w.emit('lanternpop', f.x, f.y - 14, who, run.a);
  if (run.a % 5 === 0) w.emit('storm', f.x, f.y, who, run.a * 8);
}

const hang = (w: World, n: number): void => void thing(w, FOE.lantern, SPOTS[n]!.x, SPOTS[n]!.y, 1, n);

/** Somebody in the way now and then, never a fight. */
function company(w: World): void {
  const here = w.foes.filter((f) => alive(f) && f.kind < FOE.lever).length;
  if (here >= 1 + Math.ceil(w.crew / 2)) return;
  const side = w.rng.next() < 0.5;
  if (w.run.partT % 840 === 300) spawnFoe(w, FOE.duster, side ? 20 : w.room.width - 20, 70);
  else {
    const [x, y] = ROOFS[w.rng.int(0, ROOFS.length - 1)]!;
    spawnFoe(w, FOE.sock, x, y - 40);
  }
}
