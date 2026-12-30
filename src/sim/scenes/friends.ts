import { FLOOR } from '../rooms';
import { MODE, PICKUP, type Foe } from '../state';
import type { World } from '../world';
import { say } from './kit';

/** Who comes to help, and when at the latest. Each of them helps once, in a big way. */
export const HELP = { cook: 1, champ: 2, dog: 3 } as const;
const COMES = [240, 760, 1280] as const;
/** Steps after an entrance: the big moment, and gone again. */
export const LANDS = [92, 74, 86] as const;
export const VISIT = 210;
/** They never let a quick crew win without them. */
const AT = [0.52, 0.42, 0.32] as const;

/** `a` is who is here or was here last, `b` is how long ago he came, plus one. */
export function friends(w: World, f: Foe): void {
  const { run } = w;
  if (run.b) {
    const lands = LANDS[run.a - 1] ?? 90;
    if (run.b++ === lands) help(w, f);
    // it stands there with its mouth open, like everybody else
    if (run.b < lands) Object.assign(f, { mode: MODE.dazed, t: 0, rest: 30 });
    if (run.b > VISIT) Object.assign(run, { b: 0, c: run.partT });
    return;
  }
  // one entrance at a time, and a fight in between
  if (run.a > 2 || f.mode === MODE.slam || run.partT < run.c + 300) return;
  if (run.partT < (COMES[run.a] ?? 0) && f.hp > f.max * (AT[run.a] ?? 0)) return;
  run.a++;
  run.b = 1;
  w.emit('cheer', 380, 100, -1, run.a);
  say(w, 55 + run.a);
  if (run.a === HELP.cook) w.emit('beep', 0, FLOOR, -1, 1);
}
/** True while the street is not finished, whatever its health says. */
export const waiting = (w: World): boolean => w.run.a < 3 || w.run.b > 0;

function help(w: World, f: Foe): void {
  const { a } = w.run;
  f.hp = Math.max(1, f.hp - f.max * 0.09);
  f.flash = 8;
  Object.assign(f, { mode: MODE.dazed, t: 0, rest: 170, vx: 0 });
  w.emit('shake', f.x, f.y, -1, 8, 1);
  if (a === HELP.cook) {
    w.emit('splash', f.x, f.y - 60);
    w.emit('hit', f.x, f.y - 60, -1, 30, 1);
    // dinner for everybody
    w.heroes.forEach((h, i) => {
      if (h.on)
        w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: i % 4, x: 190 + i * 40, y: FLOOR - 120, vx: 0, vy: 0, t: 0, life: 900 });
    });
  } else if (a === HELP.champ) {
    w.emit('slam', f.x, f.y - 90, -1, 5);
    w.emit('hug', f.x, f.y - 90, -1, 0);
  } else {
    w.emit('soak', f.x, f.y - 30);
    for (const h of w.heroes) if (h.on) h.special = Math.max(h.special, 60);
  }
}
