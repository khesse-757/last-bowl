import { BTN } from '../input';
import { hitFoe } from '../combat';
import { toward } from '../body';
import { FLOOR } from '../rooms';
import { ACT, FOE, HERO, PHASE, ZONE, type Foe } from '../state';
import type { World } from '../world';
import { ambush, type Exit, type Party } from './doors';
import { arc, fighters, finish, lastHit, lead, next, say, cakes, thing, zone, type Scene } from './kit';

export const POT = 372;
export const EXIT = 812;
/** Owner of the table with the one bowl on it. */
export const LAST_BOWL = 9;
/** Steps: a smell, a look around, a verdict, and the lamps go. */
export const BEATS = { smell: 70, look: 130, not: 215, out: 300 } as const;
/** And then it really goes wrong: dark, the wall comes down, windows, a face, dinner leaves, the table goes over. */
export const WRONG = {
  wall: 36,
  burst: 78,
  face: 96,
  sniff: 126,
  sees: 212,
  grabs: 262,
  gone: 296,
  cook: 350,
  flip: 476,
  fight: 494,
} as const;
const TABLE_AT = 250;
/** Where the Stink holds the last bowl when it tips over. */
export const BOWL_UP = { x: 300, y: 112, from: TABLE_AT } as const;
/** The end of it: the light goes, everybody looks at everybody. */
export const LAST = { suck: 20, look: 84, go: 130 } as const;

export const BOOTH_DOORS: readonly Exit[] = [
  { look: 'front', x: 36, y: FLOOR, vx: 1.6, vy: -1 },
  { look: 'window', x: 178, y: 176, vx: 1.6, vy: -2.2, up: 14 },
  { look: 'window', x: 590, y: 176, vx: -1.6, vy: -2.2, up: 14 },
  { look: 'hole', x: 470, y: 62, vx: -0.6, vy: 0.4, up: -8 },
];
const { sock, cologne, duster, raccoon, rat } = FOE;
/** About forty seconds of it: laundry from both sides, a visitor, and something with a rotor. */
export const BOOTH_GUESTS: readonly Party[] = [
  [[sock, 1], [sock, 2]],
  [[sock, 1], [sock, 2], [cologne, 0]],
  [[sock, 2], [sock, 3]],
  [[duster, 3], [sock, 1], [sock, 2]],
  [[cologne, 0], [sock, 3], [sock, 2]],
  [[duster, 3], [sock, 1], [sock, 2], [sock, 0]],
  // and when it seems to be over: two who know what to do with somebody who stays far away.
  // They come from the side where dinner glows in the kitchen door, so that is where the fight ends up
  [[raccoon, 2], [raccoon, 3], [sock, 1]],
  [[rat, 2], [duster, 3], [sock, 1]],
]; // prettier-ignore

/** Dinner goes very wrong. */
export const booth: Scene = {
  parts: false,
  start(w, part) {
    for (const x of [140, 300, 520, 690]) thing(w, FOE.lantern, x, 128, 1);
    cakes(w, arc(666, 120, 5, 16, 14));
    if (part) return flip(w);
    const n = Math.max(2, w.crew);
    zone(w, ZONE.table, 250, 234, 0, 0, { hp: n, life: 60000, owner: LAST_BOWL });
    let seat = 0;
    for (const h of w.heroes)
      if (h.on)
        Object.assign(h, { act: ACT.feast, t: 0, combo: ++seat, safe: 0, x: 250 + (seat - 1 - (n - 1) / 2) * w.tune.emote.seatWidth });
  },
  step(w) {
    const { run } = w;
    if (run.part === 0) return dinner(w);
    if (run.part === 1) return wrong(w);
    if (run.part === 2) {
      if (ambush(w, BOOTH_GUESTS, BOOTH_DOORS, 300)) {
        lastHit(w, lead(w), 180);
        next(w, 3);
        w.missiles = [];
      }
      return;
    }
    if (run.partT === LAST.suck) w.emit('suck', EXIT, 180);
    if (run.partT > LAST.look && run.partT < LAST.go)
      w.heroes.forEach((h, i) => h.act === ACT.free && !h.vx && (h.face = Math.floor((run.partT + i * 9) / 16) % 2 ? 1 : -1));
    if (run.partT === LAST.go) say(w, 3, EXIT, 120);
    if (run.partT > LAST.suck && lead(w) > EXIT - 24) finish(w);
  },
  brain(w, f) {
    if (f.kind === FOE.topping) return (swept(w, f), true);
    if (f.kind === FOE.lantern) return (hang(w, f), true);
    return false;
  },
  far: (w) => [0, 0.05, 0.1 + 0.8 * Math.min(1, w.run.a / BOOTH_GUESTS.length), 0.95][w.run.part] ?? 0,
  guide: (w) => (w.run.part > 2 ? { x: EXIT, y: FLOOR, hurry: true } : null),
};

function dinner(w: World): void {
  const t = w.run.partT;
  if (t === BEATS.smell) {
    w.emit('smell', POT, 180);
    for (let k = 0; k < 7; k++) w.gas.emit(POT + k * 6 - 20, 186, -0.6 - k * 0.12, -0.9 - (k % 3) * 0.3, HERO.coach, 0.8, 0, 0);
  }
  if (t === BEATS.look) say(w, 1, 250, 150);
  if (t === BEATS.not) say(w, 2, 250, 150);
  // everybody looks at everybody
  const coach = w.heroes.find((h) => h.on && h.kind === HERO.coach);
  if (t > BEATS.look && t < BEATS.not) w.heroes.forEach((h, i) => (h.face = Math.floor((t + i * 9) / 18) % 2 ? 1 : -1));
  // and then at COACH, who does not even look up
  if (t >= BEATS.not - 20 && coach) for (const h of w.heroes) if (h !== coach) h.face = Math.sign(coach.x - h.x) || 1;
  if (skips(w)) return toFight(w);
  if (t < BEATS.out) return;
  next(w, 1);
  w.emit('flicker', 250, 100);
}

/** Dinner and the theft, once they have begun. */
export const canSkipDinner = (w: World): boolean =>
  w.room.scene === 1 && w.run.phase === PHASE.fight && ((w.run.part === 0 && w.run.partT > 25) || (w.run.part === 1 && w.run.partT > 12));
const skips = (w: World): boolean => canSkipDinner(w) && w.heroes.some((h) => h.on && h.held & BTN.skip);
/** Straight to the fight. Only the Skip button does it, never a fight button. */
export function toFight(w: World): void {
  w.foes = w.foes.filter((f) => f.kind !== FOE.topping);
  if (!w.zones.some((z) => z.kind === ZONE.wall)) flip(w);
  next(w, 2);
  // whoever loses does not have to sit through dinner again
  w.run.mark = 2;
}

/** Nobody can hurt or be hurt in here. It is quick, and they are up on their feet before the first sock. */
function wrong(w: World): void {
  const t = w.run.partT;
  if (skips(w)) return toFight(w);
  if (t === WRONG.wall) w.emit('rumble', 430, 60);
  if (t === WRONG.burst) for (const d of BOOTH_DOORS) if (d.look !== 'front') w.emit('glass', d.x, d.y - 20);
  // it leans in, and for one long breath it forgets that it is a monster. Then it sees four people looking at it
  if (t === WRONG.face) w.emit('rumble', TABLE_AT, 90);
  if (t === WRONG.sniff) w.emit('sniffs', TABLE_AT, 100);
  if (t === WRONG.sees) w.emit('hush', TABLE_AT, 100);
  if (t === WRONG.grabs) {
    w.emit('roar', TABLE_AT, 90);
    w.emit('thief', TABLE_AT, 90);
  }
  if (t === WRONG.cook) say(w, 35, TABLE_AT, 150);
  // out of the bowl, up, and gone with the wind
  if (t >= WRONG.gone && t < WRONG.gone + 18 && (t - WRONG.gone) % 6 === 0) {
    const n = (t - WRONG.gone) / 6;
    Object.assign(thing(w, FOE.topping, BOWL_UP.x + n * 8, BOWL_UP.y, 9999, n), { vx: 1.6, vy: -2.6, grounded: 0 });
    w.emit('scream', BOWL_UP.x, BOWL_UP.y, -1, n);
  }
  if (t === WRONG.flip) flip(w);
  if (t >= WRONG.fight) toFight(w);
}

/** The table goes over and is a wall now. Theirs breaks on it, yours flies over. */
function flip(w: World): void {
  w.zones = w.zones.filter((z) => z.kind !== ZONE.table);
  for (const h of w.heroes) if (h.on && h.act === ACT.feast) Object.assign(h, { act: ACT.free, t: 0, combo: 0, face: 1, safe: 40 });
  zone(w, ZONE.wall, 330, FLOOR, 14, 34, { owner: COVER, hp: 120, t: 20, life: 60000 });
  w.emit('flip', 330, FLOOR - 20);
  if (w.run.part !== 1) next(w, 2);
}
/** Nobody printed this wall. */
export const COVER = 9;

/** Screaming, all the way off the top right corner. */
function swept(w: World, f: Foe): void {
  f.vx = toward(f.vx, 5, 0.09);
  f.vy = toward(f.vy, -1.4 + Math.sin(f.t * 0.2 + f.tag) * 1.2, 0.3);
  f.y += f.vy;
  f.x += f.vx;
  f.face = f.t % 12 < 6 ? 1 : -1;
  if (f.x > w.room.width + 30) w.foes = w.foes.filter((o) => o !== f);
}

/** Hit it and the chain lets go. Whoever is under it finds out. */
function hang(w: World, f: Foe): void {
  if (!f.rest) return;
  f.vy += 0.4;
  f.y += f.vy;
  const under = fighters(w).filter((o) => Math.abs(o.x - f.x) < 24 && Math.abs(o.y - 12 - f.y) < 26);
  for (const o of under)
    hitFoe(w, o, {
      damage: 40,
      dir: Math.sign(o.x - f.x),
      push: 120,
      lift: 120,
      stunMs: 700,
      who: -1,
      from: 'support',
      freezeMs: 60,
      shake: 3,
    });
  if (f.y < FLOOR - 6 && !under.length) return;
  w.foes = w.foes.filter((o) => o !== f);
  w.emit('lampfall', f.x, f.y);
}
