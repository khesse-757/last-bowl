import { hitFoe } from '../combat';
import { FLOOR } from '../rooms';
import { FOE, ZONE, type Foe } from '../state';
import type { World } from '../world';
import { flee } from './booth';
import { arc, fighters, finish, FIRST, first, lead, next, say, spawnIn, swirls, thing, things, up, zone, zonesOf, type Scene } from './kit';

export const BIN = 640;
export const HATCH = 905;
const GATES = [725, 1110] as const;
export const SINK = 1860;
/** The dish washer, which opens behind whoever is pushing. */
export const WASHER = 1250;
const HOOK = 188;

const gate = (w: World, n: number) => zone(w, ZONE.solid, GATES[n]!, FLOOR, 14, 150, { owner: 1 });
const open = (w: World) => {
  for (const z of zonesOf(w, ZONE.solid, 1)) w.emit('gate', z.x, FLOOR - 40);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.solid || z.owner !== 1);
};

/** Catch dinner in the kitchen: a bin full of socks, pots to knock into them, a button up high, and a fridge door against the plates. */
export const kitchen: Scene = {
  start(w) {
    gate(w, 0);
    zone(w, ZONE.solid, 1190, FLOOR, 18, 92, { owner: 2 });
    for (const x of [790, 860, 940]) thing(w, FOE.pot, x, HOOK, 9999);
    for (const n of [0, 1, 2]) thing(w, FOE.topping, 210 + n * 22, 190, 9999, n);
    swirls(w, [
      ...arc(160, 170, 5),
      ...arc(304, 124, 6),
      ...arc(456, 168, 4),
      [752, 140],
      [772, 140],
      [1030, 116],
      [1048, 116],
      ...arc(1300, 128, 6, 26, 30),
      ...arc(1560, 128, 6, 26, 30),
    ]);
  },
  step(w) {
    const { run } = w;
    if (run.part === 0) {
      // the laundry bin: one after the other, out of the lid
      const all = 8 + (w.crew - 1) * 4;
      if (lead(w) > 430 && run.a < all && run.partT % 40 === 0 && spawnIn(w, FOE.sock, BIN, FLOOR - 40, run.a % 2 ? -2.2 : -1.2, -4.6))
        run.a++;
      if (run.a >= all && !fighters(w).length) {
        next(w, 1);
        open(w);
        gate(w, 1);
        thing(w, FOE.lever, 1046, 136, 1, 1);
        // with more hands there are two buttons, far apart
        if (w.crew > 2) thing(w, FOE.lever, 770, 158, 1, 2);
        w.run.c = 1;
      }
    } else if (run.part === 1) {
      const all = 7 + (w.crew - 1) * 4;
      if (
        lead(w) > 770 &&
        run.a < all &&
        run.partT % 50 === 0 &&
        spawnIn(w, run.a === 3 ? FOE.cologne : FOE.sock, HATCH, FLOOR - 30, run.a % 2 ? 1.6 : -1.6)
      )
        run.a++;
      if (!things(w, FOE.lever).length && !fighters(w).length && run.a >= all) {
        next(w, 2);
        open(w);
        say(w, 4, 1300, 120);
      }
    } else {
      if (lead(w) > 1125 && run.partT % 62 === 0) {
        // the broth has found the plates: one high, one low
        const low = Math.floor(run.partT / 62) % 3 !== 1;
        zone(w, ZONE.hazard, SINK - 20, low ? FLOOR - 8 : FLOOR - 40, 18, 12, { owner: 1, hp: -3.4, life: 200 });
        w.emit('plate', SINK - 20, FLOOR - 40);
      }
      // and somebody turned on the dish washer, behind them
      if (
        lead(w) > 1330 &&
        run.a < 3 + w.crew * 3 &&
        run.partT % 70 === 0 &&
        spawnIn(w, run.a === 4 ? FOE.cologne : FOE.sock, WASHER, FLOOR - 24, 2.6, -4)
      )
        run.a++;
      push(w);
      if (lead(w) > SINK - 50) {
        say(w, 5, SINK, 120);
        finish(w);
      }
    }
  },
  brain(w, f) {
    if (f.kind === FOE.topping) return (flee(w, f, 700), true);
    if (f.kind === FOE.pot) return (swing(w, f), true);
    return false;
  },
  killed(w, f, who) {
    if (f.kind === FOE.lever) first(w, FIRST.lever, Math.max(0, who));
  },
  guide(w, i) {
    const { part } = w.run;
    if (part === 0) return { x: Math.min(600, 440 + i * 24), y: FLOOR };
    if (part === 1) {
      const l = things(w, FOE.lever);
      const mine = l[i % Math.max(1, l.length)];
      return mine && !(fighters(w).length > 2) ? { x: mine.x - 14, y: mine.y, hit: true } : { x: 880, y: FLOOR };
    }
    return { x: SINK, y: FLOOR, hurry: true };
  },
};

/** The fridge door is on wheels. Lean on it and it goes, and plates break on the other side. */
function push(w: World): void {
  const [door] = zonesOf(w, ZONE.solid, 2);
  if (!door) return;
  if (door.x > SINK - 110) {
    // the end of the push: it falls over, and dinner is right behind it
    w.zones = w.zones.filter((z) => z !== door);
    return w.emit('crash', door.x, FLOOR - 30);
  }
  w.heroes.forEach((h, i) => {
    if (!up(w).includes(h) || !(h.aimX > 0) || h.y < FLOOR - 30 || door.x - h.x > 28 || door.x < h.x) return;
    door.x += 1.5;
    h.x += 0.4;
    first(w, FIRST.fridge, i);
  });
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
