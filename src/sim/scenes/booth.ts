import { BTN } from '../input';
import { hitFoe } from '../combat';
import { toward } from '../body';
import { FLOOR } from '../rooms';
import { ACT, FOE, HERO, ZONE, type Foe } from '../state';
import type { World } from '../world';
import { ambush, type Exit, type Party } from './doors';
import { arc, fighters, finish, lead, next, say, swirls, thing, zone, type Scene } from './kit';

export const POT = 372;
export const EXIT = 812;
/** Steps: a smell, a look around, a verdict, and the lamps go. */
export const BEATS = { smell: 70, look: 130, not: 215, out: 300 } as const;
/** And then it really goes wrong: dark, the wall comes down, windows, a face, dinner leaves, the table goes over. */
export const WRONG = { wall: 36, burst: 78, face: 96, gone: 160, flip: 176, fight: 200 } as const;
/** The end of it: the light goes, everybody looks at everybody. */
export const LAST = { suck: 20, look: 84, go: 130 } as const;

export const BOOTH_DOORS: readonly Exit[] = [
  { look: 'front', x: 36, y: FLOOR, vx: 1.6, vy: -1 },
  { look: 'window', x: 178, y: 176, vx: 1.6, vy: -2.2, up: 14 },
  { look: 'window', x: 590, y: 176, vx: -1.6, vy: -2.2, up: 14 },
  { look: 'hole', x: 470, y: 62, vx: -0.6, vy: 0.4, up: -8 },
];
const { sock, cologne, duster } = FOE;
/** About forty seconds of it: laundry from both sides, a visitor, and something with a rotor. */
export const BOOTH_GUESTS: readonly Party[] = [
  [[sock, 1], [sock, 2]],
  [[sock, 1], [sock, 2], [cologne, 0]],
  [[sock, 2], [sock, 3]],
  [[duster, 3], [sock, 1], [sock, 2]],
  [[cologne, 0], [sock, 3], [sock, 2]],
  [[duster, 3], [sock, 1], [sock, 2], [sock, 0]],
]; // prettier-ignore

/** Dinner goes very wrong. */
export const booth: Scene = {
  parts: false,
  start(w, part) {
    for (const x of [140, 300, 520, 690]) thing(w, FOE.lantern, x, 128, 1);
    swirls(w, arc(666, 120, 5, 16, 14));
    if (part) return flip(w);
    const n = Math.max(2, w.crew);
    zone(w, ZONE.table, 250, 234, 0, 0, { hp: n, life: 60000 });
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
  if (t > BEATS.look && t < BEATS.not) w.heroes.forEach((h, i) => (h.face = Math.floor((t + i * 9) / 18) % 2 ? 1 : -1));
  // any button skips the talking
  if (t < BEATS.out && !(t > 25 && w.heroes.some((h) => h.on && h.held & (BTN.smash | BTN.jump | BTN.shoot | BTN.support)))) return;
  next(w, 1);
  w.emit('flicker', 250, 100);
}

/** Nobody can hurt or be hurt in here. It is quick, and they are up on their feet before the first sock. */
function wrong(w: World): void {
  const t = w.run.partT;
  if (t === WRONG.wall) w.emit('rumble', 430, 60);
  if (t === WRONG.burst) for (const d of BOOTH_DOORS) if (d.look !== 'front') w.emit('glass', d.x, d.y - 20);
  if (t === WRONG.face) w.emit('roar', 430, 90);
  // out of the pot, up, and gone with the wind
  if (t >= WRONG.gone && t < WRONG.gone + 18 && (t - WRONG.gone) % 6 === 0) {
    const n = (t - WRONG.gone) / 6;
    Object.assign(thing(w, FOE.topping, POT + n * 8, 190, 9999, n), { vx: 1.6, vy: -4.2, grounded: 0 });
    w.emit('scream', POT, 170, -1, n);
  }
  if (t === WRONG.flip) flip(w);
  if (t >= WRONG.fight) next(w, 2);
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
