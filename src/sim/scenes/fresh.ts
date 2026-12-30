import { addCakes } from '../bowls';
import { alive } from '../combat';
import { FLOOR } from '../rooms';
import { AIR, FOE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { finish, thing, things, up, type Goal, type Scene } from './kit';

/** Steps it lasts, and how long the medal hangs there. */
export const FRESH_TIME = 45 * 60;
const AFTER = 190;
/** The longest chain that earns bronze, silver and gold. */
export const MEDALS = [5, 10, 16] as const;
export const medalOf = (chain: number): number => MEDALS.filter((n) => chain >= n).length;

/** Where they float: three rows, each a boost above the last, and tanks among the crates. */
const ROWS = [
  { y: 176, from: 74, gap: 98, count: 6, tank: 2 },
  { y: 132, from: 122, gap: 98, count: 5, tank: 3 },
  { y: 92, from: 74, gap: 122, count: 5, tank: 2 },
] as const;
export const SPOTS = ROWS.flatMap((r, row) =>
  Array.from({ length: r.count }, (_, i) => ({ x: r.from + i * r.gap, y: r.y, tank: i % r.tank === r.tank - 1 ? 1 : 0, row })),
);
export const isTank = (f: Foe): boolean => SPOTS[f.tag]?.tank === 1;

/** `a` is the chain right now, `c` the longest one, `d` how many popped. */
export const fresh: Scene = {
  start(w) {
    for (const h of w.heroes) if (h.on) h.gas = 100;
    for (let n = 0; n < SPOTS.length; n += n % 5 === 3 ? 2 : 1) float(w, n);
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      if (run.partT > AFTER) finish(w);
      return;
    }
    const crew = up(w);
    for (const h of crew) if (h.grounded) h.gas = Math.max(h.gas, 60);
    // the chain lives for as long as anybody is in the air
    if (run.a && crew.every((h) => h.grounded)) run.a = 0;
    if (run.partT % 26 === 0) refill(w);
    if (run.partT < FRESH_TIME) return;
    Object.assign(run, { part: 1, partT: 0 });
    for (const f of things(w, FOE.crate)) w.emit(isTank(f) ? 'freshair' : 'cratebreak', f.x, f.y - 12);
    w.foes = [];
    // whatever they reached, the street can breathe
    for (const x of [90, 240, 400, 550]) w.fog.punch(x, 130, 200, 1);
    w.emit('storm', 320, 100, -1, run.c);
  },
  brain(w, f) {
    const spot = SPOTS[f.tag];
    if (f.kind !== FOE.crate || !spot) return false;
    // in the second half they start to drift
    const late = Math.max(0, w.run.partT / FRESH_TIME - 0.4);
    f.x = spot.x + Math.sin(w.run.partT * 0.02 + spot.row * 2) * 60 * late;
    f.y = spot.y + Math.sin(w.run.partT * 0.05 + f.tag) * 4;
    return true;
  },
  /** A hammer does nothing here, not even the one under JARL's jump. */
  soak: (_w, _f, from) => (from === 'gas' ? 1 : 0),
  killed(w, f, who) {
    const { run } = w;
    run.a++;
    run.d++;
    run.c = Math.max(run.c, run.a);
    const h = w.heroes[who];
    // the next fart is on the house
    if (h) Object.assign(h, { airUsed: h.airUsed & ~AIR.boost, gas: Math.min(100, h.gas + (isTank(f) ? 100 : 24)) });
    if (who >= 0) addCakes(w, who, 1);
    w.emit(isTank(f) ? 'freshair' : 'cratebreak', f.x, f.y - 12, who);
    w.fog.punch(f.x, f.y, isTank(f) ? 210 : 70, 1);
    if (run.a % 5 === 0) w.emit('storm', f.x, f.y, who, run.a * 8);
  },
  guide: (w, i) => (w.run.part ? null : nearest(w, w.heroes[i] as Hero)),
  far: (w) => (w.run.part ? 1 : w.run.partT / FRESH_TIME),
};

/** A crate hangs under its balloons, so a little below the middle of one is the best place for a fart. */
function nearest(w: World, h: Hero): Goal | null {
  const far = (f: Foe) => Math.abs(f.x - h.x) + Math.abs(f.y - h.y) * 1.4;
  const f = things(w, FOE.crate).sort((a, b) => far(a) - far(b))[0];
  return f ? { x: f.x, y: Math.min(FLOOR, f.y - 4), hurry: true, fart: true } : null;
}

const float = (w: World, n: number): void => void thing(w, FOE.crate, SPOTS[n]!.x, SPOTS[n]!.y, 1, n);

/** An empty spot fills up again, but never right on top of somebody. */
function refill(w: World): void {
  const here = w.foes.filter(alive);
  if (here.length >= Math.min(SPOTS.length, 11 + w.crew)) return;
  const free = SPOTS.map((_, n) => n).filter((n) => {
    const s = SPOTS[n]!;
    return !w.foes.some((f) => f.tag === n) && !w.heroes.some((h) => h.on && Math.hypot(h.x - s.x, h.y - s.y) < 56);
  });
  if (free.length) float(w, free[w.rng.int(0, free.length - 1)]!);
}
