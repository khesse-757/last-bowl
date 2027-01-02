import { isRobot } from '../bowls';
import { HERO_SIZE, heroHigh } from '../body';
import { statsOf } from '../stats';
import { ACT, FOE, MODE, ZONE, type Hero } from '../state';
import type { World } from '../world';
import { finish, glide, thing, things, zone, zonesOf, type Goal, type Scene } from './kit';
import { clean, got, MINUTE, take } from './minute';
import { BALLOON, BOXES, CRANE, DEEP, edgeAt, FROM, GOLD, LINES, patternOf, PATTERNS, ROOFS, SEEN, SPOTS, timeAt } from './rushCourse';
import { grabs } from './swing';

/**
 * Rooftop Rush: one minute over the roofs. The picture goes its own way, a hundred lanterns show you yours, and whoever falls is
 * dropped back in two seconds later. It is the same minute every time.
 */
/** Steps until he is back. */
export const AWAY = 120;
/** The golden one is only for somebody who has missed fewer than this. */
export const FORGIVEN = 10;
const AFTER = 50;
/** How close he has to come. */
const REACH = { x: 12, up: 12, down: 12 } as const;
export const MOVER = { crane: 9, balloon: 8 } as const;
/** How far he may run ahead, and how close to the left side he may be. */
const ROOM = { left: 26, right: SEEN - 70 } as const;

export const GOLDEN = 100;
/** With the golden one it is a hundred and one. */
export const scoreOf = (w: World): number => w.run.d + w.run.b;
export const craneAt = (t: number): number => {
  // it is on the left when the first of the crew gets there
  const u = (t - timeAt(CRANE.from - 230)) / CRANE.every;
  return CRANE.from + (CRANE.to - CRANE.from) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2));
};
/** Waits at the end of a roof, then goes with the picture until the last roof is there. */
export function balloonAt(t: number): { x: number; y: number } {
  const goes = timeAt(BALLOON.x - 210);
  const ends = timeAt(BALLOON.to - 210);
  const u = Math.max(0, Math.min(ends, t) - goes);
  const rise = Math.min(1, u / 60) * BALLOON.up;
  return { x: BALLOON.x + edgeAt(goes + u) - edgeAt(goes), y: BALLOON.y - rise + Math.sin(t * 0.05) * 2 };
}

/** `a` is the chain, `b` is 1 with the golden one, `c` the longest chain, `d` how many, `mark` how many went by, `wave` which one goes by next. */
export const rush: Scene = {
  start(w) {
    clean(w);
    Object.assign(w.run, { mark: 0, wave: 0 });
    for (const l of LINES) zone(w, ZONE.spring, l.x, l.y, l.w, 6, { owner: 1, hp: l.hp });
    for (const b of BOXES) {
      zone(w, ZONE.solid, b.x, b.y, 30, 30, { owner: 3 });
      thing(w, FOE.crate, b.x, b.y, 16, 50);
    }
    zone(w, ZONE.plat, craneAt(0), CRANE.y, CRANE.w, 8, { owner: MOVER.crane });
    zone(w, ZONE.plat, BALLOON.x, BALLOON.y, BALLOON.w, 8, { owner: MOVER.balloon });
    w.heroes.forEach((h, i) => h.on && Object.assign(h, { gas: 100, y: ROOFS[0]!.y, x: 190 - i * 24, safe: 0 }));
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      if (run.partT > AFTER) finish(w);
      return;
    }
    const edge = edgeAt(run.partT);
    move(w, MOVER.crane, craneAt(run.partT), CRANE.y);
    const b = balloonAt(run.partT);
    move(w, MOVER.balloon, b.x, b.y);
    w.heroes.forEach((h, i) => h.on && runner(w, h, i, edge));
    boxes(w, edge);
    lanterns(w, edge);
    if (run.partT < MINUTE) return;
    Object.assign(run, { part: 1, partT: 0 });
    w.emit('storm', edge + 240, 100, -1, run.c);
  },
  floor: () => DEEP + 60,
  brain: (_w, f) => f.kind === FOE.crate,
  guide: (w, i) => {
    const h = w.heroes[i] as Hero;
    const n = SPOTS.findIndex((s, k) => !got(w, k) && s.x > h.x - 10);
    const s = SPOTS[n];
    return s && !w.run.part ? ({ x: s.x, y: s.y + 24, hurry: true, fart: true } satisfies Goal) : null;
  },
  far: (w) => (w.run.part ? 1 : w.run.partT / MINUTE),
};

function move(w: World, owner: number, x: number, y: number): void {
  const z = zonesOf(w, ZONE.plat, owner)[0];
  if (z) glide(w, z, x - z.x, y - z.y);
}

/** Where somebody can land a moment from now. */
function dropAt(edge: number): number {
  const wish = edge + 210;
  let best = wish;
  let far = Infinity;
  for (const r of ROOFS) {
    if (r.w < 70) continue;
    const x = Math.max(r.x + 26, Math.min(r.x + r.w - 46, wish));
    if (Math.abs(x - wish) < far && x > edge + 60 && x < edge + ROOM.right) [best, far] = [x, Math.abs(x - wish)];
  }
  return best;
}

/** Nobody can be hurt up here. But whoever falls, falls. */
function runner(w: World, h: Hero, i: number, edge: number): void {
  h.hp = statsOf(w.tune, h.kind).health;
  if (h.act === ACT.down) {
    // `revive` counts the steps until he is back
    Object.assign(h, { x: edge + 210, y: DEEP + 40, vx: 0, vy: 0, t: 0, safe: 2 });
    if (--h.revive > 0) return;
    Object.assign(h, {
      x: dropAt(edge),
      y: 84,
      act: ACT.free,
      t: 0,
      revive: 0,
      airUsed: 0,
      safe: 60,
      airT: 255,
      boostT: 255,
      fly: 0,
      grabT: 30,
      held: 0,
    });
    return w.emit('dropped', h.x, h.y, i);
  }
  if (h.grounded) h.gas = Math.max(h.gas, 45);
  if (h.act !== ACT.ride) {
    if (h.x < edge + ROOM.left) Object.assign(h, { x: edge + ROOM.left, vx: Math.max(h.vx, 0) });
    if (h.x > edge + ROOM.right) Object.assign(h, { x: edge + ROOM.right, vx: Math.min(h.vx, 1) });
    grabs(w, i);
  }
  if (h.y < DEEP - 20) return;
  w.emit('tumble', h.x, DEEP - 40, i);
  Object.assign(h, { act: ACT.down, t: 0, revive: AWAY, fly: 0 });
  if (!isRobot(w, i)) w.run.a = 0;
}

/** Smashed, or rolled over by the picture. */
function boxes(w: World, edge: number): void {
  for (const z of zonesOf(w, ZONE.solid, 3)) {
    const box = things(w, FOE.crate).find((f) => Math.abs(f.x - z.x) < 4);
    if (box && box.x > edge + 60) continue;
    z.life = 0;
    if (box) w.foes = w.foes.filter((f) => f !== box);
    w.emit('crash', z.x, z.y - 12);
  }
  w.foes = w.foes.filter((f) => f.mode !== MODE.dying || f.t < 20);
}

const touches = (w: World, h: Hero, x: number, y: number, more = 0): boolean =>
  h.on > 0 &&
  h.act !== ACT.down &&
  Math.abs(h.x - x) < REACH.x + more + (HERO_SIZE[h.kind]?.half ?? 9) &&
  h.y > y - REACH.up - more &&
  h.y - heroHigh(w, h) < y + REACH.down + more;

function lanterns(w: World, edge: number): void {
  const { run } = w;
  for (let n = run.wave; n < SPOTS.length; n++) {
    const s = SPOTS[n]!;
    if (s.x > edge + 640) break;
    if (got(w, n)) continue;
    const here = s.or ? [s, s.or] : [s];
    for (const o of here) {
      const by = w.heroes.findIndex((h) => touches(w, h, o.x, o.y));
      if (by < 0) continue;
      pop(w, n, o.x, o.y, by);
      break;
    }
  }
  if (!run.b && run.mark < FORGIVEN) {
    const by = w.heroes.findIndex((h) => touches(w, h, GOLD.x, GOLD.y, 10));
    if (by >= 0) {
      run.b = 1;
      w.emit('golden', GOLD.x, GOLD.y, by);
    }
  }
  // behind the picture is gone
  while (run.wave < SPOTS.length && Math.max(SPOTS[run.wave]!.x, SPOTS[run.wave]!.or?.x ?? 0) < edge + 4) {
    const n = run.wave++;
    if (got(w, n)) continue;
    run.mark++;
    run.a = 0;
    w.emit('lanternmiss', SPOTS[n]!.x, SPOTS[n]!.y, -1, n);
  }
}

function pop(w: World, n: number, x: number, y: number, who: number): void {
  const { run } = w;
  const h = w.heroes[who]!;
  take(w, n);
  run.d++;
  run.a++;
  run.c = Math.max(run.c, run.a);
  h.gas = Math.min(100, h.gas + 9);
  w.emit('lanternpop', x, y, who, run.a);
  const p = patternOf(n);
  if (PATTERNS[p]!.every((_, k) => got(w, FROM[p]! + k))) w.emit('pattern', x, y, who, PATTERNS[p]!.length);
}
