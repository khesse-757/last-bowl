import { FLOOR } from '../rooms';
import { FOE, GATE, PICKUP, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import {
  arc,
  fighters,
  finish,
  FIRST,
  first,
  lead,
  next,
  say,
  spawnIn,
  cakes,
  thing,
  things,
  up,
  zone,
  zonesOf,
  type Goal,
  type Scene,
} from './kit';

/** Where enemies come from: a stairwell on the low road, a chimney on the high one. */
export const STAIRS = [600, 1120] as const;
export const CHIMNEYS = [470, 860] as const;
export const PLATES = [
  { x: 1330, y: FLOOR },
  { x: 1400, y: 100 },
] as const;
const HIGH = 100;
/** The last two holes something climbs out of: a skylight on the low road and a chimney past the high plate. */
export const LAST = [{ x: 1240, y: FLOOR - 10 }, { x: 1455, y: HIGH - 30 }] as const; // prettier-ignore
/** How long a plate stays down after somebody steps off. Alone that is just enough. */
const PATIENCE = 260;

/** Each bell rolls up the shutter with the same bell on it. */
export const BELLS = [{ x: 600, y: HIGH, opens: 11 }, { x: 860, y: FLOOR - 10, opens: 12 }, { x: 1150, y: HIGH, opens: 13 }] as const; // prettier-ignore

const shut = (w: World, x: number, y: number, h: number, owner: number) => zone(w, ZONE.solid, x, y, 14, h, { owner });
function open(w: World, owner: number): void {
  for (const z of zonesOf(w, ZONE.solid, owner)) w.emit('gate', z.x, z.y - 40, -1, GATE.slats);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.solid || z.owner !== owner);
}

/** Two roads, one door. What opens the low road is up high, and the other way round. */
export const rooftops: Scene = {
  start(w) {
    // the low road is walled off to under the high one, and the high one has a fence of its own
    shut(w, 560, FLOOR, 126, 11);
    shut(w, 910, HIGH, 96, 12);
    shut(w, 1130, FLOOR, 126, 13);
    shut(w, 1560, FLOOR, 230, 14);
    for (const b of BELLS) thing(w, FOE.lever, b.x, b.y, 1, b.opens);
    for (let n = 0; n < 5; n++) bird(w, 300 + n * 240, n);
    cakes(w, [
      ...arc(255, 116, 4, 14, 8),
      ...arc(360, 78, 5),
      ...arc(640, 212, 6),
      ...arc(760, 78, 5),
      ...arc(960, 212, 5),
      ...arc(1230, 78, 5),
      ...arc(1190, 212, 5),
    ]);
  },
  step(w) {
    const { run } = w;
    if (run.t === 100) say(w, 9);
    if (run.t % 420 === 0 && things(w, FOE.pigeon).length < 4) bird(w, Math.min(1500, lead(w) + 330), run.t);
    // each door lets out a small gang, once, when somebody gets near
    [...STAIRS, ...CHIMNEYS].forEach((x, n) => {
      const y = n < 2 ? FLOOR - 24 : HIGH - 30;
      const near = up(w).some((h) => Math.abs(h.x - x) < 190 && Math.abs(h.y - y) < 80);
      const bit = 1 << n;
      if (near && !(run.a & bit)) run.a += bit;
      if (!(run.a & bit)) return;
      const out = Math.floor(run.b / 8 ** n) % 8;
      if (out < 4 && run.t % 44 === n * 11 && spawnIn(w, out === 2 && n % 2 === 1 ? FOE.cologne : FOE.sock, x, y, n % 2 ? 1.5 : -1.5))
        run.b += 8 ** n;
    });
    plates(w);
    if (lead(w) > 1640) finish(w);
  },
  brain: (w, f) => (f.kind === FOE.pigeon ? (coo(w, f), true) : false),
  killed(w, f, who) {
    if (f.kind === FOE.lever) {
      open(w, f.tag);
      first(w, FIRST.lever, Math.max(0, who));
    }
    // it was carrying lunch
    if (f.kind === FOE.pigeon)
      for (let n = 0; n < 3; n++)
        w.pickups.push({ id: w.id(), kind: PICKUP.cake, sub: 0, x: f.x + (n - 1) * 16, y: f.y + 10, vx: 0, vy: 0, t: 0, life: 1e7 });
  },
  guide,
};

function bird(w: World, x: number, n: number): void {
  Object.assign(thing(w, FOE.pigeon, x, 66 + (n % 3) * 12, 4, n % 250), { grounded: 0, face: -1, speed: 66 + (n % 3) * 12 });
}
function coo(w: World, f: Foe): void {
  f.vx = f.face * 0.9;
  f.x += f.vx;
  f.y = f.speed + Math.sin((w.run.tick + f.id * 20) * 0.05) * 9;
  if (f.x < 60 || f.x > w.room.width - 60) f.face = f.x < 60 ? 1 : -1;
}

/** Two plates and one door. With friends you stand on both, alone the first one gives you a few seconds. */
function plates(w: World): void {
  const { run } = w;
  if (run.part === 1) return roll(w);
  if (run.part) return;
  const on = PLATES.map((p) => up(w).some((h) => Math.abs(h.x - p.x) < 26 && Math.abs(h.y - p.y) < 6));
  // c and d count down after the last foot leaves
  run.c = on[0] ? PATIENCE : Math.max(0, run.c - 1);
  run.d = on[1] ? PATIENCE : Math.max(0, run.d - 1);
  if ((run.c === PATIENCE - 1 || run.d === PATIENCE - 1) && !(run.c && run.d)) say(w, 10);
  if ((run.c && !on[0] && run.c % 30 === 0) || (run.d && !on[1] && run.d % 30 === 0)) w.emit('beep', 1360, 100, -1, 0);
  if (!run.c || !run.d) return;
  next(w, 1);
  w.emit('gate', 1560, 200);
}

/** The big door rolls up while somebody holds a plate, both of them with friends, and every chimney empties itself. */
function roll(w: World): void {
  const { run } = w;
  const on = PLATES.map((p) => up(w).some((h) => Math.abs(h.x - p.x) < 26 && Math.abs(h.y - p.y) < 6));
  run.c = on[0] ? PATIENCE : 0;
  run.d = on[1] ? PATIENCE : 0;
  const [door] = zonesOf(w, ZONE.solid, 14);
  if (door && (w.crew > 1 ? on[0] && on[1] : on[0] || on[1])) {
    // more friends, heavier door
    const pace = 0.46 - w.crew * 0.06;
    door.h -= pace;
    door.y -= pace;
    if (run.partT % 40 === 0) w.emit('beep', door.x, 160, -1, 1);
  }
  if (run.partT % 56 === 0) {
    const low = (run.partT / 56) % 2;
    spawnIn(w, run.partT % 392 === 0 ? FOE.cologne : FOE.sock, low ? LAST[0].x : LAST[1].x, low ? LAST[0].y : LAST[1].y, low ? 1.6 : -1.6);
  }
  if (door && door.h > 90) return;
  next(w, 2);
  open(w, 14);
}

function guide(w: World, i: number): Goal | null {
  const h = w.heroes[i] as Hero;
  const levers = things(w, FOE.lever).sort((a, b) => a.x - b.x);
  const goal = levers[0];
  if (fighters(w).some((f) => Math.abs(f.x - h.x) < 120 && Math.abs(f.y - h.y) < 40)) return null;
  const robots = (w.run.robots >> i) & 1;
  if (goal && !robots) return route(h, goal.x - 16, goal.y, true);
  if (goal) return route(h, goal.x - 60, i % 2 ? FLOOR : HIGH);
  if (w.run.part === 2) return route(h, 1680, FLOOR);
  // people share the plates out, a robot takes the one that is still free
  const seat = w.heroes.slice(0, i).reduce((n, o) => n + o.on, 0);
  const taken = PLATES.map((p) => up(w).some((o) => o !== h && Math.abs(o.x - p.x) < 40 && Math.abs(o.y - p.y) < 20));
  let n = w.crew > 1 ? seat % 2 : w.run.d || w.run.part ? 0 : 1;
  if (robots && taken[n]) n = 1 - n;
  return route(h, PLATES[n]!.x, PLATES[n]!.y);
}

/** Ways up from the low road, each a small stair of ledges. */
const WAYS = [
  [205, 186, 280, 140, 340, 100],
  [645, 170, 712, 100],
  [1070, 170, 1090, 100],
  [1255, 170, 1240, 100],
] as const;
function route(h: Hero, x: number, y: number, hit = false): Goal {
  if (y > HIGH + 30) return { x, y: h.y < y - 20 && Math.abs(h.x - x) > 60 ? h.y : y, hit, hurry: true };
  if (h.y < HIGH + 6) return { x, y, hit, hurry: true };
  // the nearest stair that does not lie past a wall
  const way = WAYS.reduce((a, b) => (Math.abs(b[0] - h.x) < Math.abs(a[0] - h.x) ? b : a));
  for (let n = 0; n < way.length; n += 2) if (h.y > way[n + 1]! + 4) return { x: way[n]!, y: way[n + 1]!, hurry: true };
  return { x, y, hit, hurry: true };
}
