import { launch } from '../missiles';
import { hitFoe } from '../combat';
import { FLOOR } from '../rooms';
import { FOE, GATE, MISSILE, MODE, ZONE, type Foe } from '../state';
import { spawnFoe } from '../enemies';
import type { World } from '../world';
import { hotShelves, putShelves } from './shelves';
import { ARENA } from './rooms';
import { ambush, type Exit, type Party } from './doors';
import {
  checkpoint,
  arc,
  fighters,
  lastHit,
  finish,
  FIRST,
  first,
  lead,
  might,
  next,
  say,
  cakes,
  thing,
  things,
  up,
  zone,
  zonesOf,
  type Scene,
} from './kit';

/** A stack of crates, then a shutter with a red button painted on it. */
export const GATES = [725, 1140] as const;
const HOOK = 188;
/** Two pots in the last room. Knocked into an open mouth, they choke it. */
const THROW = [1248, 1410] as const;
export const LEVER = { x: 1046, y: 138 } as const;

export const KITCHEN_DOORS: readonly Exit[] = [
  { look: 'vent', x: 330, y: 70, vx: 0.8, vy: 0.5, up: -14 },
  { look: 'sink', x: 520, y: FLOOR, vx: -1.2, vy: -4.6, up: 40 },
  { look: 'bin', x: 650, y: FLOOR, vx: -1.8, vy: -5, up: 24 },
  { look: 'freezer', x: 778, y: FLOOR, vx: 1.6, vy: -1.5 },
  { look: 'hatch', x: 930, y: FLOOR, vx: -1.4, vy: -3.4, up: 22 },
  { look: 'shelf', x: 1110, y: 128, vx: -2, vy: -1.6, up: 8 },
  { look: 'vent', x: 860, y: 70, vx: -0.8, vy: 0.5, up: -14 },
];
const { sock, raccoon, rat, can, flies, cologne } = FOE;
/** The prep line: from above, out of the sink, and somebody lives in the bin. */
export const PREP: readonly Party[] = [
  [[sock, 0], [sock, 1]],
  [[raccoon, 2], [sock, 0]],
  [[flies, 1], [sock, 0], [sock, 2]],
  [[raccoon, 2], [sock, 1]],
  [[flies, 1], [sock, 0], [raccoon, 2]],
  [[raccoon, 2], [rat, 1], [raccoon, 0]],
]; // prettier-ignore
/** The hot side: cans off the shelf, a pot lid with a rat behind it, and the freezer at your back. */
export const HOT: readonly Party[] = [
  [[can, 5], [rat, 4]],
  [[cologne, 3], [can, 5]],
  [[rat, 3], [can, 5], [sock, 6]],
  [[can, 5], [cologne, 3], [rat, 4]],
  [[raccoon, 3], [raccoon, 4], [can, 5]],
]; // prettier-ignore
/** What the machine calls for when it is losing. */
const HELP = [sock, raccoon, sock, can] as const;

const gate = (w: World, n: number) => zone(w, ZONE.solid, GATES[n]!, FLOOR, 14, 170, { owner: 1 });
const open = (w: World) => {
  for (const z of zonesOf(w, ZONE.solid, 1))
    w.emit('gate', z.x, FLOOR - 40, -1, z.x === GATES[0] ? GATE.boxes : z.x === GATES[1] ? GATE.slats : GATE.puff);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.solid || z.owner !== 1);
};

/** Everything in this kitchen has an opinion. Prep line, hot side, and the thing that does the dishes. */
export const kitchen: Scene = {
  start(w, part) {
    putShelves(w);
    const at = [70, 770, 1230][part] ?? 70;
    w.heroes.forEach((h, i) => h.on && part && Object.assign(h, { x: at + i * 16, homeX: at }));
    if (part < 2) gate(w, part);
    for (const x of part < 2 ? [820, 880, 985, ...THROW] : THROW) thing(w, FOE.pot, x, HOOK, 9999);
    if (part === 1) buttons(w);
    if (part === 0) cakes(w, [...arc(160, 166, 5), ...arc(304, 120, 6), ...arc(456, 166, 4)]);
    if (part < 2) cakes(w, [[752, 136], [772, 136], [1030, 96], [1048, 96], [1066, 96]]); // prettier-ignore
  },
  step(w) {
    const { run } = w;
    if (run.part === 0) {
      if (lead(w) < 210 && !run.a) return;
      if (!ambush(w, PREP, KITCHEN_DOORS, 330)) return;
      enter(w, 1);
      buttons(w);
      gate(w, 1);
    } else if (run.part === 1) {
      if (lead(w) < 770 && !run.a) return;
      plates(w);
      if (!ambush(w, HOT, KITCHEN_DOORS, 360) || things(w, FOE.lever).length) return;
      enter(w, 2);
      say(w, 4, 1300, 120);
    } else fightWasher(w);
  },
  brain(w, f) {
    if (f.kind === FOE.pot) return (swing(w, f), true);
    return false;
  },
  killed(w, f, who) {
    if (f.kind === FOE.lever) first(w, FIRST.lever, Math.max(0, who));
  },
  far: (w) => Math.min(1, lead(w) / ARENA.washer) * 0.8 + (w.run.part === 2 && w.run.c ? 0.1 : 0),
  guide(w, i) {
    const { part, a, c } = w.run;
    if (part === 0) return lead(w) < 300 || !fighters(w).length ? { x: Math.min(640, 430 + i * 24), y: FLOOR } : null;
    if (part === 1) {
      const l = things(w, FOE.lever);
      const mine = l[i % Math.max(1, l.length)];
      if (mine && a > 0 && fighters(w).length < 3) return { x: mine.x - 14, y: mine.y, hit: true };
      return fighters(w).length ? null : { x: 900, y: FLOOR };
    }
    return c === 1 ? null : { x: c ? ARENA.to - 60 : ARENA.from + 140, y: FLOOR, hurry: true };
  },
};

function enter(w: World, part: number): void {
  next(w, part);
  open(w);
  checkpoint(w, part);
}

/** With more hands there are two buttons, far apart. */
export const buttonsOf = (w: World): readonly { x: number; y: number }[] => (w.crew > 2 ? [LEVER, { x: 770, y: 160 }] : [LEVER]);

function buttons(w: World): void {
  buttonsOf(w).forEach((b, n) => thing(w, FOE.lever, b.x, b.y, 1, n + 1));
}

/** The hatch shakes red before the first plate and stands open until the second is out. */
export function hatchOf(w: World): 'peek' | 'open' | null {
  const beat = w.run.part === 1 && w.run.d ? w.run.partT % 260 : 0;
  return beat >= 200 && beat < 234 ? 'peek' : beat >= 234 && beat < 262 ? 'open' : null;
}

/** Somebody behind the hatch is throwing the good china. */
function plates(w: World): void {
  const { run } = w;
  const [x, y] = [930, FLOOR];
  const aim = up(w).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (!aim || run.a < 1 || Math.abs(aim.x - x) < 60) return;
  const beat = run.partT % 260;
  // only a hatch that shook may throw: nobody walks into a plate that was never announced
  if (beat === 200) run.d = 1;
  if (beat === 259) run.d = 0;
  if (!run.d) return;
  const dir = Math.sign(aim.x - x) || 1;
  if (beat === 200) w.emit('windup', x, y - 30, -1, FOE.washer);
  if (beat !== 234 && beat !== 254) return;
  const high = beat === 234 ? 38 : 11;
  launch(w, { kind: MISSILE.plate, from: 0, x: x + dir * 26, y: y - high, vx: dir * 3, vy: 0 });
  w.emit('plate', x, y - high, -1, 0, dir);
}

/** `c`: 0 before, 1 while it stands, 2 once it is scrap. */
function fightWasher(w: World): void {
  const { run } = w;
  const it = w.foes.find((f) => f.kind === FOE.washer);
  if (!run.c) {
    if (lead(w) < ARENA.from + 90) return;
    // the shutter comes down behind the last one in
    for (const h of w.heroes) if (h.on) h.x = Math.max(ARENA.from + 26, h.x);
    zone(w, ZONE.solid, ARENA.from, FLOOR, 14, 170, { owner: 1 });
    const f = spawnFoe(w, FOE.washer, ARENA.washer, FLOOR);
    f.hp = f.max = w.tune.washer.health * (0.45 + might(w) * 0.55);
    Object.assign(f, { rest: 80, face: -1 });
    Object.assign(run, { c: 1, a: 0, d: 0 });
    w.emit('bossin', f.x, f.y - 60, -1, f.kind);
    return;
  }
  if (run.c === 1) {
    hotShelves(w);
    // nobody flies out over the shutter, or gets washed out under it
    for (const h of w.heroes) if (h.on) h.x = Math.max(ARENA.from + 18, h.x);
    if (!it || it.mode === MODE.dying) {
      Object.assign(run, { c: 2, d: 0 });
      lastHit(w, it?.x ?? ARENA.washer, FLOOR - 40);
      return;
    }
    // it calls for help twice, and never while it is choking
    const wants = it.hp < it.max * 0.66 ? (it.hp < it.max * 0.33 ? 2 : 1) : 0;
    if (run.a < wants && it.mode === MODE.calm) {
      run.a++;
      for (let n = 0; n < 1 + Math.floor(w.crew / 2); n++) {
        const f = spawnFoe(w, HELP[(run.a * 2 + n) % HELP.length]!, it.x - 30 - n * 14, FLOOR - 60);
        Object.assign(f, { vx: -2 - n * 0.5, vy: -3, grounded: 0, face: -1 });
        w.emit('door', f.x, f.y, -1, f.kind, -1);
      }
    }
    return;
  }
  // the bang first, then out through the hole it left
  if (it) return;
  if (++run.d === 60) {
    say(w, 5, ARENA.to, 120);
    open(w);
  }
  if (run.d > 60 && lead(w) > ARENA.to - 80) finish(w);
}

/** Hangs and swings. Hit, it flies off its hook at whoever is in the way, then climbs back. */
function swing(w: World, f: Foe): void {
  if (!f.rest) {
    if (f.hp === f.max) return;
    // `face` is the way it was hit, `speed` remembers its hook
    Object.assign(f, { rest: 150, vx: f.face * 6, vy: 0.9, hp: f.max, speed: f.x });
    first(w, FIRST.pot, 0);
    return;
  }
  f.hp = f.max;
  f.x += f.rest > 110 ? f.vx : 0;
  f.y = Math.min(FLOOR - 4, f.y + (f.rest > 110 ? f.vy : 0));
  f.rest--;
  if (f.rest === 1) {
    Object.assign(f, { x: f.speed, y: HOOK, vx: 0, vy: 0, rest: 0 });
    return;
  }
  if (f.rest < 110) return;
  for (const o of fighters(w)) {
    if (Math.abs(o.x - f.x) > 22 || Math.abs(o.y - 12 - f.y) > 30) continue;
    hitFoe(w, o, { damage: 30, dir: Math.sign(f.vx), push: 200, lift: 150, stunMs: 500, who: -1, from: 'support', freezeMs: 50, shake: 2 });
    w.emit('clang', f.x, f.y);
  }
}
