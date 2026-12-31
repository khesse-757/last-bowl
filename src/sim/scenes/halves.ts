import { FLOOR } from '../rooms';
import { FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { bump, tough } from './cheese';
import { say, thing, up, zone, type Goal } from './kit';

export const ROOFS = [
  { x: 210, w: 230 },
  { x: 560, w: 230 },
] as const;
export const ROOF_Y = 122;
/** Hurt both within this long. Alone he gives you more time, because he likes an audience. */
export const together = (w: World): number => (w.crew > 1 ? 330 : 720);
/** How often it has to happen. */
export const cracks = (w: World): number => (w.crew > 2 ? 4 : w.crew > 1 ? 3 : 2);
const TURN = 230;
const STREET = 0;
const TOP = 1;

/** The roofs and steps of the street. */
export function streetFurniture(w: World): void {
  for (const r of ROOFS) zone(w, ZONE.plat, r.x, ROOF_Y, r.w, 8, { owner: 1 });
  for (const x of [60, 385, 710]) zone(w, ZONE.plat, x, 180, 56, 8, { owner: 1 });
}

export function halvesStart(w: World): void {
  streetFurniture(w);
  for (const tag of [STREET, TOP])
    Object.assign(thing(w, FOE.halfCheese, tag ? 560 : 300, tag ? ROOF_Y : FLOOR, 5000, tag), {
      mode: MODE.calm,
      rest: 60 + tag * 50,
      speed: 5000,
    });
}

/** `a` and `b` count down while a half is hurt, `c` counts the cracks. */
export function halvesStep(w: World, done: () => void): void {
  const { run } = w;
  run.a = Math.max(0, run.a - 1);
  run.b = Math.max(0, run.b - 1);
  const halves = w.foes.filter((f) => f.kind === FOE.halfCheese);
  for (const f of halves) {
    const key = f.tag ? 'b' : 'a';
    if (run[key]) {
      f.speed = f.hp;
      continue;
    }
    if (f.speed - f.hp < tough(w, 40)) continue;
    run[key] = together(w);
    Object.assign(f, { mode: MODE.dazed, t: 0, vx: 0 });
    w.emit('slam', f.x, f.y, -1, 2);
    if (!(run.a && run.b) && run.c === 0) say(w, 29);
  }
  if (!run.a || !run.b) return;
  // both at once: that hurts
  run.c++;
  run.a = run.b = 0;
  for (const f of halves) {
    w.emit('crack', f.x, f.y - 16);
    Object.assign(f, { mode: MODE.calm, rest: 80, speed: f.hp, t: 0, flash: 6 });
  }
  if (run.c < cracks(w)) return void say(w, 30);
  done();
}

/** One rolls along the street, one throws crumbs from the roofs. */
export function halve(w: World, f: Foe): void {
  const hurt = f.tag ? w.run.b : w.run.a;
  if (hurt) {
    f.mode = MODE.dazed;
    return;
  }
  if (f.mode === MODE.dazed) Object.assign(f, { mode: MODE.calm, rest: 50, t: 0 });
  // alone, they take turns. While one of them works, the other one gives advice
  const turn = Math.floor(w.run.partT / TURN) % 2;
  if (w.crew < 2 && f.mode === MODE.calm && f.tag !== turn && !w.run.a && !w.run.b) f.rest = Math.max(f.rest, 24);
  if (f.tag) roof(w, f);
  else street(w, f);
}

function street(w: World, f: Foe): void {
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  f.y = FLOOR;
  if (f.mode === MODE.calm) {
    f.face = h ? Math.sign(h.x - f.x) || f.face : f.face;
    if (f.rest-- > 0) return;
    Object.assign(f, { mode: MODE.warn, t: 0 });
    w.emit('warn', f.x, f.y - 40, -1, 1);
  } else if (f.mode === MODE.warn) {
    if (f.t > 46) Object.assign(f, { mode: MODE.act, t: 0, bounces: 1 });
  } else {
    f.x += f.face * 4.1;
    bump(w, f, 14, 15, 30);
    if (f.x > 40 && f.x < 720) return;
    f.x = Math.max(41, Math.min(719, f.x));
    w.emit('slam', f.x, f.y - 8, -1, 1);
    f.face *= -1;
    if (f.bounces-- <= 0) Object.assign(f, { mode: MODE.calm, rest: 85, t: 0 });
  }
}

function roof(w: World, f: Foe): void {
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  f.y = ROOF_Y;
  if (f.mode === MODE.calm) {
    f.face = h ? Math.sign(h.x - f.x) || f.face : f.face;
    if (f.rest-- > 0) return;
    Object.assign(f, { mode: MODE.warnSlam, t: 0 });
    w.emit('warn', f.x, f.y - 40, -1, 1);
    // a crumb over everybody's head: first its shadow, then the crumb
    for (const o of up(w).slice(0, 2)) zone(w, ZONE.hazard, o.x, 30, 20, 16, { owner: 5, hp: 0, life: 150 });
  } else if (f.mode === MODE.warnSlam) {
    if (f.t < 50) return;
    // then it hops over to the other roof
    Object.assign(f, { mode: MODE.slam, t: 0, vx: ((f.x < 385 ? 560 : 210) - f.x) / 44 });
    w.emit('hop', f.x, f.y, -1, 2);
  } else {
    f.x += f.vx;
    f.y = ROOF_Y - Math.sin((f.t / 44) * Math.PI) * 46;
    bump(w, f, 12, 15, 26);
    if (f.t < 44) return;
    w.emit('slam', f.x, ROOF_Y, -1, 1);
    Object.assign(f, { mode: MODE.calm, rest: 95, t: 0, y: ROOF_Y, vx: 0 });
  }
}

export function halvesGuide(w: World, i: number, h: Hero): Goal | null {
  const { run } = w;
  const pick = w.crew > 1 ? w.heroes.slice(0, i).reduce((n, o) => n + o.on, 0) % 2 : run.a ? 1 : 0;
  const mine = (pick ? run.b : run.a) && !(pick ? run.a : run.b) && w.crew > 2 ? 1 - pick : pick;
  const f = w.foes.find((o) => o.kind === FOE.halfCheese && o.tag === mine);
  if (!f) return null;
  if (!f.tag && f.mode === MODE.act && Math.abs(f.x - h.x) < 90 && (f.x - h.x) * f.face < 0) return { x: h.x, y: h.y - 60, hurry: true };
  if (f.tag && h.y > ROOF_Y + 20) {
    // by way of the nearest step
    const step = [60, 385, 710].reduce((a, b) => (Math.abs(b - h.x) < Math.abs(a - h.x) ? b : a));
    if (h.y > 184) return { x: step, y: 180, hurry: true };
    const roof = Math.abs(f.x - 210) < Math.abs(f.x - 560) ? ROOFS[0] : ROOFS[1];
    return { x: Math.max(roof.x - roof.w / 2 + 14, Math.min(roof.x + roof.w / 2 - 14, h.x)), y: ROOF_Y, hurry: true };
  }
  return { x: f.x - Math.sign(f.x - h.x || 1) * 24, y: f.y, hit: true, hurry: Math.abs(h.y - f.y) > 40 || !!(f.tag ? run.a : run.b) };
}
