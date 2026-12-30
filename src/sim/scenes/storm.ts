import { addCakes } from '../bowls';
import { alive } from '../combat';
import { spawnFoe } from '../enemies';
import { FLOOR } from '../rooms';
import { FOE, MODE } from '../state';
import type { World } from '../world';
import { finish, type Scene } from './kit';

/** Steps it lasts, and how long a combo lives without a hit. */
export const STORM_TIME = 45 * 60;
export const COMBO_LIVES = 100;
/** A moment for the explosion. */
const AFTER = 130;

/** Where they come from: both ends of the street, out of the sky, and up from the street itself. */
const EVERYWHERE = [
  { x: 14, y: FLOOR - 20, vx: 3, vy: -3 },
  { x: 626, y: FLOOR - 20, vx: -3, vy: -3 },
  { x: 160, y: 20, vx: 0.6, vy: 1 },
  { x: 480, y: 20, vx: -0.6, vy: 1 },
  { x: 320, y: 10, vx: 0, vy: 1 },
  { x: 230, y: FLOOR - 4, vx: -1, vy: -7 },
  { x: 410, y: FLOOR - 4, vx: 1, vy: -7 },
] as const;

/** `a` is the combo right now, `b` how long it still lives, `c` the biggest one, `d` every hit there was. */
export const storm: Scene = {
  start(w) {
    for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 100, special: Math.max(h.special, 60) });
    w.emit('storm', 320, 100, -1, 0);
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      if (run.partT > AFTER) finish(w);
      return;
    }
    for (const h of w.heroes) if (h.on) h.gas = Math.max(h.gas, 40);
    count(w);
    // more and more of them, and more with friends
    const share = run.partT / STORM_TIME;
    const most = 11 + Math.round(share * 7) + w.crew * 2;
    if (run.partT > 50 && run.partT % (share < 0.5 ? 9 : 6) === 0 && w.foes.filter(alive).length < most) throwIn(w);
    if (run.partT >= STORM_TIME) laundry(w);
  },
  guide: () => null,
  far: (w) => (w.run.part ? 1 : w.run.partT / STORM_TIME),
};

function throwIn(w: World): void {
  const d = EVERYWHERE[w.rng.int(0, EVERYWHERE.length - 1)] ?? EVERYWHERE[0];
  const f = spawnFoe(w, FOE.sock, d.x, d.y);
  Object.assign(f, { hp: 16, max: 16, vx: d.vx * (0.7 + w.rng.next() * 0.6), vy: d.vy, grounded: 0, face: Math.sign(d.vx) || 1 });
}

/** Every hit pays, and every tenth one shakes the street. */
function count(w: World): void {
  const { run } = w;
  if (run.b > 0 && --run.b === 0) run.a = 0;
  for (const e of [...w.events]) {
    if (e.type !== 'hit' || e.who < 0) continue;
    run.a++;
    run.d++;
    run.b = COMBO_LIVES;
    run.c = Math.max(run.c, run.a);
    addCakes(w, e.who, 1);
    w.emit('cake', e.x, e.y, e.who, 1);
    if (run.a % 10 === 0) {
      w.emit('storm', e.x, e.y, e.who, run.a);
      w.emit('shake', e.x, e.y, e.who, Math.min(9, 2 + run.a / 25), 0);
    }
  }
}

/** All of it goes up at once. */
function laundry(w: World): void {
  const best = w.run.c;
  Object.assign(w.run, { part: 1, partT: 0, c: best });
  const { x } = w.heroes.find((h) => h.on) ?? { x: 320 };
  w.emit('laundry', 320, 150, -1, best);
  w.emit('bigone', x, 180, -1, 9);
  for (let n = w.foes.length; n < 34; n++) spawnFoe(w, FOE.sock, 40 + ((n * 97) % 560), 60 + ((n * 53) % 160));
  w.foes.forEach((f, n) => Object.assign(f, { mode: MODE.dying, t: 0, grounded: 0, vx: ((n * 37) % 13) - 6, vy: -5 - ((n * 29) % 7) }));
}
