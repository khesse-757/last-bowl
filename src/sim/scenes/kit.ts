import { alive } from '../combat';
import { spawnFoe } from '../enemies';
import { ACT, FOE, PHASE, PICKUP, ZONE, type EventType, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { carry } from '../riders';
import { peace } from './peace';

/** Where a robot should be, and whether there is something to hit. */
export interface Goal {
  x: number;
  y: number;
  /** Hit what is there. */
  hit?: boolean;
  /** Do not stop to fight on the way. */
  hurry?: boolean;
  /** It opens with a fart: jump again right under it. */
  fart?: boolean;
  /** Stand here and send a Punt to whatever hangs over this spot. */
  punt?: number;
  /** Get low. */
  duck?: boolean;
}

/** One scene of Last Call. All of its state lives in `run` and in the usual lists, so it fits in a snapshot. */
export interface Scene {
  /** Sets everything up. `part` is where the crew starts again after losing. */
  start(w: World, part: number): void;
  step(w: World): void;
  guide(w: World, i: number, stood?: number): Goal | null;
  /** Moves the scene's own creatures. False leaves one to its usual brain. */
  brain?(w: World, f: Foe): boolean;
  /** The ground, where it is not flat. */
  floor?(w: World, x: number): number;
  /** Where a floor at this height is broken through. The middle of every hole. */
  gaps?(w: World, y: number): readonly number[];
  killed?(w: World, f: Foe, who: number): void;
  /** A pod came down here. */
  hatched?(w: World, x: number, y: number, which: number): void;
  /** How much of a hit counts. For bosses who want to be beaten their own way. */
  soak?(w: World, f: Foe, from: string, who: number): number;
  /** True while nothing can finish him yet, because the best part is still to come. */
  spared?(w: World, f: Foe): boolean;
  /** Where a bowl puts you, if the spot you fell on is no place to stand. */
  rescue?(w: World, h: Hero): void;
  /** How much of it is done, 0 to 1, where that is not simply how far right you are. */
  far?(w: World): number;
  /** True when losing starts the current part again and not the whole scene. */
  parts?: boolean;
}

/** Half of a hole in a floor. */
export const HOLE = 21;

/** Things that can be hit but never fight. */
export const isThing = (f: Foe): boolean => f.kind >= FOE.lever;
/** Somebody who joined the crew is nobody's enemy. */
export const isFriend = (f: Foe): boolean =>
  (f.kind === FOE.dog && f.tag > 0) || ((f.kind === FOE.champ || f.kind === FOE.coo || f.kind === FOE.hog) && f.tag === SHOOK);
/** Somebody who has seen who really has the bowl. It has to fit in a byte. */
export const SHOOK = 240;
export const fighters = (w: World): Foe[] => w.foes.filter((f) => alive(f) && !isFriend(f) && (!isThing(f) || f.kind === FOE.scooter));
/** Never more than this many of them at once. A full crew in the journey meets bigger groups, the old street stays as it was. */
export const limitOf = (w: World): number => (w.room.scene ? [8, 9, 12, 14] : [8, 8, 9, 10])[Math.max(0, w.crew - 1)] as number;

/** The only way an enemy gets into a scene: out of something. Null when there are enough of them already. */
export function spawnIn(w: World, kind: number, x: number, y: number, vx = 0, vy = -3.4): Foe | null {
  if (fighters(w).length >= limitOf(w)) return null;
  const f = spawnFoe(w, kind, x, y);
  const { sock, cologne } = w.tune.scenes;
  if (kind === FOE.sock) f.hp = f.max = sock;
  if (kind === FOE.cologne) f.hp = f.max = cologne;
  Object.assign(f, { vx, vy, grounded: 0, face: Math.sign(vx) || -1 });
  w.emit('door', x, y, -1, kind, Math.sign(vx));
  return f;
}

/** Something to hit. `tag` tells the scene which one it is. */
export function thing(w: World, kind: number, x: number, y: number, hp: number, tag = 0): Foe {
  return Object.assign(spawnFoe(w, kind, x, y), { hp, max: hp, tag, rest: 0 });
}
export const things = (w: World, kind: number): Foe[] => w.foes.filter((f) => f.kind === kind && alive(f));

export function zone(w: World, kind: number, x: number, y: number, width: number, h: number, more: Partial<Zone> = {}): Zone {
  const z: Zone = { id: w.id(), kind, owner: 0, x, y, w: width, h, t: 0, life: 60000, hp: 0, ...more };
  w.zones.push(z);
  return z;
}
export const zonesOf = (w: World, kind: number, owner = -1): Zone[] =>
  w.zones.filter((z) => z.kind === kind && (owner < 0 || z.owner === owner));

/** Moves something people stand on, and everybody on it. */
export function glide(w: World, z: Zone, dx: number, dy: number): void {
  const top = z.kind === ZONE.solid ? z.y - z.h : z.y;
  for (const b of [...w.heroes, ...w.foes]) {
    if (!b.grounded || Math.abs(b.y - top) > 1.5 || Math.abs(b.x - z.x) > z.w / 2 + 6) continue;
    b.x += dx;
    b.y += dy;
  }
  carry(w, z, dx, dy);
  z.x += dx;
  z.y += dy;
}

export const up = (w: World): Hero[] => w.heroes.filter((h) => h.on && h.act !== ACT.down);
/** How strong the crew is. A robot counts for half, because it pulls its punches. */
export const might = (w: World): number => w.heroes.reduce((n, h, i) => n + (h.on ? ((w.run.robots >> i) & 1 ? 0.5 : 1) : 0), 0);
export const lead = (w: World): number => Math.max(0, ...up(w).map((h) => h.x));
export const next = (w: World, part: number): void => void Object.assign(w.run, { part, partT: 0, a: 0, b: 0, c: 0, d: 0 });

export function cakes(w: World, spots: readonly (readonly [number, number])[]): void {
  for (const [x, y] of spots) w.pickups.push({ id: w.id(), kind: PICKUP.cake, sub: 0, x, y, vx: 0, vy: 0, t: 0, life: 1e7 });
}
/** A curve of fish cakes, the shape of a jump. */
export const arc = (x: number, y: number, count: number, gap = 18, high = 26): [number, number][] =>
  Array.from({ length: count }, (_, i) => [x + i * gap, y - Math.sin((i / (count - 1)) * Math.PI) * high]);

export function finish(w: World): void {
  if (w.run.phase === PHASE.done) return;
  Object.assign(w.run, { phase: PHASE.done, t: 0 });
  // whoever is still standing around has seen enough
  for (const f of fighters(w)) if (f.kind !== FOE.champ) w.emit('poof', f.x, f.y - 14);
  const gone = fighters(w).filter((f) => f.kind !== FOE.champ);
  w.foes = w.foes.filter((f) => !gone.includes(f));
  w.missiles = [];
  w.emit('sceneend', lead(w), 100, -1, w.room.scene ?? 0);
}

/** The last hit of a scene. Everything that watches slows down for it. */
export const lastHit = (w: World, x: number, y: number): void => {
  peace(w);
  w.emit('lasthit', x, y, -1, w.room.scene ?? 0);
};

export const say = (w: World, line: number, x = 0, y = 0): void => w.emit('line', x, y, -1, line);

/** One short line the first time anybody touches something. */
export function first(w: World, what: number, i: number, type: EventType = 'first'): void {
  if (w.run.firsts & (1 << what)) return;
  w.run.firsts |= 1 << what;
  const h = w.heroes[i];
  w.emit(type, h?.x ?? 0, (h?.y ?? 0) - 50, i, what);
}
export const FIRST = {
  cake: 0,
  bowl: 1,
  lever: 2,
  spring: 3,
  fan: 4,
  vent: 5,
  fridge: 6,
  pot: 7,
  plate: 8,
  bike: 9,
  lid: 10,
  string: 11,
  pull: 12,
  dog: 13,
} as const;

/** From here on, losing only costs you what comes after this. */
export function checkpoint(w: World, mark: number): void {
  if (mark <= w.run.mark) return;
  w.run.mark = mark;
  w.emit('checkpoint', 0, 0, -1, mark);
}
