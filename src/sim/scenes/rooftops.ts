import { FLOOR } from '../rooms';
import { coo, cooGuide, cooSoak, GAP, HERS, hangBell, NEST, nestStep, rungHers, theCoo } from './bigCoo';
import { FOE, GATE, MODE, PICKUP, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { peace } from './peace';
import { COO_TALE, COO_SEES } from './beats';
import { ashamed, tell } from './tales';
import {
  arc,
  checkpoint,
  lastHit,
  might,
  SHOOK,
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
const HIGH = 100;
/** With three or more, one of you stands up here and holds the cage open for whoever is down there. */
export const PLATE = { x: 1290, y: HIGH } as const;
export const CAGE = { x: 1380, owner: 14, h: 126 } as const;
export const ROOFS_PART = { bells: 0, falls: 1, cross: 2, comes: 3, fight: 4, sits: 5 } as const;
const P = ROOFS_PART;
/** How long everybody looks. */
const LOOK = { falls: 230, comes: COO_TALE.end + 10, sits: COO_SEES.gone } as const;
/** The sign over the gap, in steps: it sparks, it tips, it lands. */
export const SIGN = { spark: 40, tips: 76, lands: 120 } as const;
/** The last two holes something climbs out of: a skylight on the low road and a chimney past the high plate. */
export const LAST = [{ x: 1240, y: FLOOR - 10 }, { x: 1455, y: HIGH - 30 }] as const; // prettier-ignore
/** Who lives in the first stairwell, the second, and the two chimneys. Two questions each. */
const GANG = [
  [FOE.sock, FOE.rat, FOE.sock, FOE.bug],
  [FOE.can, FOE.sock, FOE.raccoon, FOE.sock],
  [FOE.sock, FOE.cologne, FOE.duster, FOE.sock],
  [FOE.duster, FOE.sock, FOE.cologne, FOE.raccoon],
] as const;

/** Each bell rolls up the shutter with the same bell on it. High, low, high, low. The last one is too much for the sign over the gap. */
export const BELLS = [{ x: 600, y: HIGH, opens: 11 }, { x: 860, y: FLOOR - 10, opens: 12 }, { x: 1150, y: HIGH, opens: 13 }, { x: 1450, y: FLOOR - 10, opens: 16 }] as const; // prettier-ignore

const shut = (w: World, x: number, y: number, h: number, owner: number) => zone(w, ZONE.solid, x, y, 14, h, { owner });
function open(w: World, owner: number): void {
  for (const z of zonesOf(w, ZONE.solid, owner)) w.emit('gate', z.x, z.y - 40, -1, GATE.slats);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.solid || z.owner !== owner);
}

/** Two roads, four bells. What opens the low road is up high, and the other way round. And then somebody wakes up. */
export const rooftops: Scene = {
  start(w, part) {
    if (part >= P.fight) return arrive(w);
    // the low road is walled off to under the high one, and the high one has a fence of its own
    shut(w, 560, FLOOR, 126, 11);
    shut(w, 910, HIGH, 96, 12);
    shut(w, 1130, FLOOR, 126, 13);
    // the sign stands on the edge of the roof. Nobody gets past it while it stands
    shut(w, GAP.from - 4, FLOOR, 300, 16);
    if (w.crew > 2) shut(w, CAGE.x, FLOOR, CAGE.h, CAGE.owner);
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
    if (run.part) return after(w);
    // no friend, link or blast carries anybody through the sign
    for (const h of w.heroes) if (h.on) h.x = Math.min(h.x, GAP.from - 20);
    if (run.t === 100) say(w, 9);
    if (run.t % 420 === 0 && things(w, FOE.pigeon).length < 4) bird(w, Math.min(1500, lead(w) + 330), run.t);
    // each door lets out a small gang, once, when somebody gets near
    [...STAIRS, ...CHIMNEYS].forEach((x, n) => {
      const y = n < 2 ? FLOOR - 24 : HIGH - 30;
      const near = up(w).some((h) => Math.abs(h.x - x) < 190 && Math.abs(h.y - y) < 80 && !walled(w, h.x, x, h.y));
      const bit = 1 << n;
      if (near && !(run.a & bit)) run.a += bit;
      if (!(run.a & bit)) return;
      const out = Math.floor(run.b / 8 ** n) % 8;
      if (out < (w.crew > 2 ? 7 : 5) && run.t % 44 === n * 11 && spawnIn(w, GANG[n]![out % 4]!, x, y, n % 2 ? 1.5 : -1.5)) run.b += 8 ** n;
    });
    cage(w);
    late(w);
    if (!things(w, FOE.lever).length) to(w, P.falls);
  },
  brain(w, f) {
    if (f.kind === FOE.pigeon) return (flap(w, f), true);
    if (f.kind !== FOE.coo) return false;
    if (w.run.part === P.fight) coo(w, f);
    return true;
  },
  soak: (w, f) => (f.kind === FOE.coo ? (w.run.part === P.fight ? cooSoak(f) : 0) : 1),
  // nobody finishes a bird. She sits down
  spared: (_, f) => f.kind === FOE.coo,
  far: (w) => (w.run.part >= P.comes ? 0.8 : (lead(w) / GAP.from) * 0.7),
  killed(w, f, who) {
    if (f.kind === FOE.lever) {
      if (f.tag === HERS.tag) return rungHers(w, f);
      if (f.tag !== 16) open(w, f.tag);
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
function flap(w: World, f: Foe): void {
  f.vx = f.face * 0.9;
  f.x += f.vx;
  f.y = f.speed + Math.sin((w.run.tick + f.id * 20) * 0.05) * 9;
  if (f.x < 60 || f.x > w.room.width - 60) f.face = f.x < 60 ? 1 : -1;
}

/** True when a shutter stands between two places on the same road. */
const walled = (w: World, a: number, b: number, y: number): boolean =>
  zonesOf(w, ZONE.solid).some((z) => (z.x - a) * (z.x - b) < 0 && y <= z.y + 4 && y > z.y - z.h);

const to = (w: World, part: number): void => next(w, part);

/** Up while somebody stands on the plate, and a good while after. */
function cage(w: World): void {
  const [door] = zonesOf(w, ZONE.solid, CAGE.owner);
  if (!door) return;
  const held = up(w).some((h) => Math.abs(h.x - PLATE.x) < 26 && Math.abs(h.y - PLATE.y) < 6);
  w.run.c = held ? 90 : Math.max(0, w.run.c - 1);
  const goal = w.run.c ? 30 : CAGE.h;
  const by = Math.max(-2, Math.min(2, goal - door.h));
  door.h += by;
  door.y = FLOOR - CAGE.h + door.h;
  if (by && w.run.t % 16 === 0) w.emit('beep', door.x, 160, -1, 0);
  if (w.run.d++ === 0) say(w, 10);
}

/** The last stretch: everything that is left comes out of two holes at once, one on each road. */
function late(w: World): void {
  const { run } = w;
  if (!up(w).some((h) => h.x > 1190)) return;
  const wave = Math.floor(run.b / 4096);
  if (wave >= 7 + (w.crew > 2 ? 5 : 0) || run.t % 40) return;
  const n = wave % 2;
  const kind = [FOE.rat, FOE.raccoon, FOE.sock, FOE.duster, FOE.can, FOE.sock, FOE.cologne][wave % 7] ?? FOE.sock;
  if (spawnIn(w, kind, LAST[n]!.x, LAST[n]!.y, n ? -1.6 : 1.6)) run.b += 4096;
}

/** The sign comes down, and so does somebody else. */
function after(w: World): void {
  const { run } = w;
  const t = run.partT;
  if (run.part === P.falls) {
    look(w);
    if (t === 1) {
      w.missiles = [];
      for (const f of fighters(w)) hitOut(w, f);
      w.emit('hush', GAP.from, 60);
    }
    if (t === SIGN.spark) w.emit('snap', GAP.from, 40);
    if (t === SIGN.tips) w.emit('gate', GAP.from, 60, -1, GATE.slats);
    if (t === SIGN.lands) {
      w.zones = w.zones.filter((z) => z.kind !== ZONE.solid || z.owner !== 16);
      w.emit('slam', (GAP.from + GAP.to) / 2, FLOOR, -1, 6);
      w.emit('cratebreak', GAP.to, FLOOR - 10);
    }
    if (t > LOOK.falls) to(w, P.cross);
  } else if (run.part === P.cross) {
    // everybody comes along
    if (up(w).length && up(w).every((h) => h.x > NEST.from + 40)) to(w, P.comes);
  } else if (run.part === P.comes) {
    look(w);
    if (t === 1) hangBell(w);
    if (t === 24) w.emit('hush', NEST.mid, 100);
    if (t === 60) w.emit('rumble', NEST.mid, 40);
    if (t === 100) Object.assign(thing(w, FOE.coo, NEST.mid + 150, -40, health(w)), { grounded: 0, mode: MODE.slam, vy: 3, face: -1 });
    const f = theCoo(w);
    if (f && f.y < FLOOR) {
      f.y = Math.min(FLOOR, f.y + 13);
      if (f.y === FLOOR) {
        Object.assign(f, { mode: MODE.calm, t: 0 });
        w.emit('slam', f.x, FLOOR, -1, 6);
      }
    }
    if (t === 150) w.emit('bossin', NEST.mid + 150, FLOOR - 40, -1, FOE.coo);
    tell(w, COO_TALE);
    if (f && t === COO_TALE.end - 12) w.emit('roar', f.x, f.y - 60);
    if (t < LOOK.comes) return;
    to(w, P.fight);
    checkpoint(w, P.fight);
    if (f) Object.assign(f, { mode: MODE.calm, rest: 30, tag: 0 });
  } else if (run.part === P.fight) {
    nestStep(w);
    const f = theCoo(w);
    if (!f || f.hp > 1.5) return;
    lastHit(w, f.x, f.y - 30);
    to(w, P.sits);
    Object.assign(f, { mode: MODE.dazed, t: 0, tag: SHOOK, vx: 0, face: Math.sign(HERS.x - f.x) || 1 });
  } else {
    look(w);
    const f = theCoo(w);
    if (!f) return finish(w);
    peace(w);
    f.y += (FLOOR - f.y) * 0.2;
    // very slowly, to the only warm thing on this roof
    if (t > 60 && Math.abs(f.x - HERS.x) > 4) Object.assign(f, { mode: MODE.calm, x: f.x + Math.sign(HERS.x - f.x) * 2.2 });
    // dinner flies by, and it is not in any of the boyz
    if (t > COO_SEES.from && t < COO_SEES.to) f.face = f.x < 1780 + (640 * (t - 90)) / 150 ? 1 : -1;
    if (t === COO_SEES.from) w.emit('thought', f.x, f.y - 80, -1, 2);
    ashamed(w, f, COO_SEES, 64);
    if (t > LOOK.sits) finish(w);
  }
}

const health = (w: World): number => w.tune.coo.health * (1 + (might(w) - 1) * 0.85);

/** Straight into the fight, for whoever lost it. */
function arrive(w: World): void {
  next(w, P.fight);
  let n = 0;
  for (const h of w.heroes) if (h.on) Object.assign(h, { x: NEST.from + 60 + n++ * 34, y: FLOOR, homeX: NEST.from + 80, homeY: FLOOR });
  hangBell(w);
  Object.assign(thing(w, FOE.coo, NEST.mid + 150, FLOOR, health(w)), { mode: MODE.calm, rest: 50, face: -1 });
}

/** Everybody looks, and nobody gets hurt for it. */
function look(w: World): void {
  w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
  for (const h of w.heroes) if (h.on) h.safe = Math.max(h.safe, 4);
}
/** They have seen the sign, and they are not staying. */
function hitOut(w: World, f: Foe): void {
  w.emit('poof', f.x, f.y - 14);
  w.foes = w.foes.filter((o) => o !== f);
}

function guide(w: World, i: number): Goal | null {
  const h = w.heroes[i] as Hero;
  const { part } = w.run;
  if (part === P.fight) return cooGuide(w, i, h);
  if (part) return { x: part === P.falls ? h.x : NEST.from + 90 + i * 20, y: FLOOR, hurry: true };
  const goal = things(w, FOE.lever).sort((a, b) => a.x - b.x)[0];
  if (fighters(w).some((f) => Math.abs(f.x - h.x) < 120 && Math.abs(f.y - h.y) < 40 && !walled(w, h.x, f.x, h.y))) return null;
  if (!goal) return null;
  const robots = (w.run.robots >> i) & 1;
  if (goal.tag === 16 && w.crew > 2) {
    // robots hold doors, people ring bells. Without robots it is whoever is closest
    const bots = w.heroes.filter((o, n) => o.on && (w.run.robots >> n) & 1);
    const best = (bots.length ? bots : up(w)).sort(
      (a, b) => Math.hypot(a.x - PLATE.x, a.y - PLATE.y) - Math.hypot(b.x - PLATE.x, b.y - PLATE.y),
    )[0];
    if (best === h) return route(h, PLATE.x, PLATE.y);
    return route(h, goal.x - 16, goal.y, true);
  }
  if (!robots) return route(h, goal.x - 16, goal.y, true);
  return route(h, goal.x - 60, i % 2 ? FLOOR : HIGH);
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
