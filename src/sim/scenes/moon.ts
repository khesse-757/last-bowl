import { hurtHero } from '../combat';
import { lob, launch } from '../missiles';
import { FLOOR } from '../rooms';
import { ACT, FOE, MISSILE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { ROUND, STEP, WALLS } from './finale';
import { ROOF_Y, ROOFS } from './halves';
import { fighters, say, spawnIn, thing, things, up, zone, zonesOf, type Goal } from './kit';

/** What it does up there and down here, in `bounces`. */
export const MOON = { wheels: 0, drop: 1, holes: 2, hops: 3, graters: 4, rings: 5 } as const;
const SKY = [MOON.wheels, MOON.holes, MOON.drop] as const;
const STREET = [MOON.hops, MOON.graters, MOON.hops, MOON.rings] as const;
/** Its underside when nobody made any noise, and after the bell. */
export const HOVER = 112;
export const LOWER = 186;
/** Shares of its health where the sky ends and where the street ends. */
export const ENDS = { sky: 0.62, street: 0.24 } as const;
/** The bell on its post between the roofs. */
export const BELL = { x: 380, y: 124, tag: 50, rest: 620, low: 210 } as const;
/** The owner of its rings. */
export const RING_OF = 9;
const { sock, cologne, rat, bug, duster, can, raccoon } = FOE;
/** Two questions at a time. */
const CLIMBERS = [
  [rat, bug, sock],
  [can, duster, sock],
  [raccoon, cologne, sock],
  [duster, bug, rat],
] as const;

export const theMoon = (w: World): Foe | undefined => things(w, FOE.moon)[0];

const calm = (f: Foe, rest: number): void => void Object.assign(f, { mode: MODE.calm, t: 0, rest, vx: 0 });
const roofAt = (x: number): (typeof ROOFS)[number] => (x < 385 ? ROOFS[0] : ROOFS[1]);

/** The roofs and steps of the street, the bell, and nothing on fire. */
export function skyStart(w: World): void {
  streetFurniture(w);
  hang(w);
}
export function streetFurniture(w: World): void {
  for (const r of ROOFS) zone(w, ZONE.plat, r.x, ROOF_Y, r.w, 8, { owner: 1 });
  for (const x of [60, 385, 710]) zone(w, ZONE.plat, x, 180, 56, 8, { owner: 1 });
}
const hang = (w: World): void => void thing(w, FOE.lever, BELL.x, BELL.y, 1, BELL.tag);

/** `a` counts until the bell hangs again, `b` and `c` are the craters, `d` is how long the noise lasts. */
export function skyStep(w: World): void {
  const { run } = w;
  run.d = Math.max(0, run.d - 1);
  if (run.partT === 20) say(w, 53);
  if (run.partT === 260) say(w, 54);
  if (!things(w, FOE.lever).length && ++run.a > BELL.rest) {
    run.a = 0;
    hang(w);
  }
}
export function rung(w: World): void {
  const f = theMoon(w);
  w.run.d = BELL.low;
  w.run.a = 0;
  if (!f) return;
  w.emit('shake', f.x, f.y, -1, 6, 0);
  Object.assign(f, { mode: MODE.dazed, t: 0, rest: BELL.low, vx: 0 });
}

/** Up in the sky. It hangs there, and everything it does comes from above. */
export function sky(w: World, f: Foe): void {
  const { run } = w;
  const angry = f.hp < f.max * 0.8;
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  const float = (y: number, share = 0.05) => {
    f.y += (y + Math.sin(run.t * 0.05) * 4 - f.y) * share;
  };
  if (f.mode === MODE.dazed) {
    // stuck in a roof, or its ears are ringing
    if (run.d) float(LOWER, 0.08);
    if (f.t > f.rest) calm(f, 30);
    return;
  }
  if (f.mode === MODE.slam) {
    f.vy += 0.6;
    f.y += f.vy;
    if (f.y < ROOF_Y) return;
    f.y = ROOF_Y + 6;
    const roof = roofAt(f.x);
    const at = Math.max(roof.x - roof.w / 2 + 34, Math.min(roof.x + roof.w / 2 - 34, f.x));
    run[roof === ROOFS[0] ? 'b' : 'c'] = at;
    w.emit('slam', f.x, ROOF_Y, -1, 5);
    w.emit('cratebreak', at, ROOF_Y);
    crush(w, f, 26, (o) => o.y > ROOF_Y - 30 && o.y < ROOF_Y + 60);
    if (angry || w.crew > 2) rings(w, at, ROOF_Y);
    Object.assign(f, { mode: MODE.dazed, t: 0, rest: 130, vx: 0 });
    return w.emit('open', f.x, f.y - 60);
  }
  if (f.mode === MODE.warnSlam) {
    // right above the roof somebody is on, or the nearest one. The shadow says so
    const roof = roofAt(h?.x ?? f.x);
    const to = Math.max(roof.x - roof.w / 2 + 40, Math.min(roof.x + roof.w / 2 - 40, h?.x ?? roof.x));
    if (f.t < 46) f.x += (to - f.x) * 0.1;
    float(HOVER - 46, 0.08);
    if (f.t > 66) Object.assign(f, { mode: MODE.slam, t: 0, vy: 1 });
    return;
  }
  float(HOVER);
  if (f.mode === MODE.warn) {
    if (f.t > 46) Object.assign(f, { mode: MODE.act, t: 0 });
    return;
  }
  if (f.mode === MODE.act) return f.bounces === MOON.wheels ? wheels(w, f, h, angry) : holes(w, f);
  f.x += (380 + Math.sin(run.t * 0.012) * 210 - f.x) * 0.03;
  f.face = Math.sign((h?.x ?? 380) - f.x) || 1;
  if (f.rest-- > 0) return;
  decide(w, f, SKY);
}

function decide(w: World, f: Foe, plan: readonly number[]): void {
  f.bounces = plan[f.tag % plan.length] ?? 0;
  Object.assign(f, {
    tag: f.tag + 1,
    t: 0,
    cling: 0,
    mode: f.bounces === MOON.drop || f.bounces === MOON.hops ? MODE.warnSlam : MODE.warn,
  });
  w.emit('warn', f.x, f.y - 70, -1, 1);
}

/** Whole cheeses, spinning, and they bounce all the way down the street. A swing sends one back. */
function wheels(w: World, f: Foe, h: Hero | undefined, angry: boolean): void {
  const many = 3 + (angry ? 1 : 0) + (w.crew > 2 ? 2 : 0);
  if (f.t % 26 === 4 && f.t < many * 26) {
    const dir = w.crew > 2 && f.t % 52 > 26 ? -1 : Math.sign((h?.x ?? 0) - f.x) || 1;
    launch(w, { kind: MISSILE.wheel, from: f.id, x: f.x + dir * 30, y: f.y - 24, vx: dir * (1.7 + ((f.t / 26) % 3) * 0.55), vy: 0.5 });
    w.emit('lob', f.x, f.y - 24, -1, 0, dir);
  }
  if (f.t > many * 26 + 20) calm(f, angry ? 45 : 70);
}

/** Moldy, and somebody lives in there. */
function holes(w: World, f: Foe): void {
  const group: number[] = [...(CLIMBERS[Math.floor(f.tag / SKY.length) % CLIMBERS.length] ?? [])];
  if (w.crew > 2) group.push(sock, cologne);
  const full = fighters(w).filter((o) => o.kind !== FOE.moon).length > 3 + (w.crew > 2 ? 2 : 0);
  group.forEach((kind, k) => {
    if (f.t === 6 + k * 16 && !full) spawnIn(w, kind, f.x + (k - 1) * 34, f.y - 20, (k - 1) * 1.7, -2);
  });
  if (f.t > group.length * 16 + 20) calm(f, 110);
}

function crush(w: World, f: Foe, damage: number, there: (h: Hero) => boolean): void {
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && Math.abs(h.x - f.x) < ROUND - 8 && there(h))
      hurtHero(w, i, damage, Math.sign(h.x - f.x) || 1, false, FOE.moon);
  });
}

/** Two rings of cheese, one each way. Jump. */
function rings(w: World, x: number, y: number, speed = 4): void {
  for (const s of [-1, 1]) zone(w, ZONE.hazard, x + s * 40, y, 22, 18, { owner: RING_OF, hp: s * speed, life: y === FLOOR ? 110 : 24 });
}

/** Down on the street it is a wrecking ball that likes you. */
export function street(w: World, f: Foe): void {
  const angry = f.hp < f.max * 0.42;
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  if (f.mode === MODE.dazed) {
    f.y += (FLOOR - f.y) * 0.3;
    if (f.t > f.rest) calm(f, 24);
    return;
  }
  if (f.mode === MODE.slam) {
    f.vy += 0.4;
    f.y += f.vy;
    f.x = Math.max(WALLS.left + ROUND, Math.min(WALLS.right - ROUND, f.x + f.vx));
    if (f.y < FLOOR) return;
    f.y = FLOOR;
    w.emit('slam', f.x, f.y, -1, 4);
    crush(w, f, 24, (o) => o.y > FLOOR - 60);
    if (angry || f.cling % 2 === 1 || w.crew > 2) rings(w, f.x, FLOOR, 4.2);
    if (++f.cling < (angry ? 4 : 3)) return hop(f, h, angry);
    Object.assign(f, { mode: MODE.dazed, t: 0, rest: 125, vx: 0 });
    return w.emit('open', f.x, f.y - 60);
  }
  f.y += (FLOOR - f.y) * 0.2;
  if (f.mode === MODE.warnSlam) return void (f.t > 50 && hop(f, h, angry));
  if (f.mode === MODE.warn) return void (f.t > 46 && Object.assign(f, { mode: MODE.act, t: 0 }));
  if (f.mode === MODE.act) {
    if (f.bounces === MOON.rings) {
      if (f.t % 42 === 4) {
        rings(w, f.x, FLOOR, 3.6 + (f.t > 60 ? 1.2 : 0));
        w.emit('clap', f.x, f.y - 8);
      }
      if (f.t > (angry ? 140 : 98)) calm(f, 60);
      return;
    }
    // graters, high and slow, one for everybody and one for where nobody is yet
    const many = 4 + (angry ? 2 : 0) + (w.crew > 2 ? 2 : 0);
    if (f.t % 15 === 3 && f.t < many * 15) {
      const n = Math.floor(f.t / 15);
      const crew = up(w);
      const to = n % 2 ? 70 + ((n * 197 + w.run.t) % 620) : (crew[n % Math.max(1, crew.length)]?.x ?? 380);
      lob(w, MISSILE.grater, f.id, f.x, f.y - ROUND * 1.6, to, FLOOR, 74);
      w.emit('lob', f.x, f.y - 100, -1, 0, Math.sign(to - f.x));
    }
    if (f.t > many * 15 + 40) calm(f, 50);
    return;
  }
  f.face = Math.sign((h?.x ?? 380) - f.x) || 1;
  if (f.rest-- <= 0) decide(w, f, STREET);
}

/** Over the crew, not at it. It lands where you were going. */
function hop(f: Foe, h: Hero | undefined, angry: boolean): void {
  const air = angry ? 50 : 58;
  const to = Math.max(WALLS.left + ROUND, Math.min(WALLS.right - ROUND, (h?.x ?? 380) + (h?.vx ?? 0) * 22));
  Object.assign(f, { mode: MODE.slam, t: 0, vx: (to - f.x) / air, vy: -(0.4 * air) / 2, face: Math.sign(to - f.x) || 1 });
}

export function moonGuide(w: World, i: number, h: Hero): Goal | null {
  const f = theMoon(w);
  if (!f) return null;
  const gap = f.x - h.x;
  const ring = zonesOf(w, ZONE.hazard, RING_OF).find((z) => (h.x - z.x) * z.hp > 0 && Math.abs(h.x - z.x) < 54 && Math.abs(h.y - z.y) < 20);
  if (ring) return { x: h.x, y: h.y - 60, hurry: true };
  if (f.mode === MODE.slam || f.mode === MODE.warnSlam) {
    const at = f.mode === MODE.slam ? f.x + f.vx * Math.max(0, 58 - f.t) : f.x;
    if (Math.abs(at - h.x) < ROUND + 14)
      return { x: h.x + (at > h.x ? -110 : 110) * (h.x < 110 || h.x > 650 ? -1 : 1), y: h.y, hurry: true };
  }
  if (w.run.part === STEP.street) return { x: f.x - (Math.sign(gap) || 1) * (ROUND - 6), y: FLOOR, hit: true };
  // the small ones first, unless it hangs low
  const low = f.y > ROOF_Y - 4;
  if (!low && fighters(w).some((o) => o.kind !== FOE.moon && Math.hypot(o.x - h.x, o.y - h.y) < 120)) return null;
  const bell = things(w, FOE.lever)[0];
  if (!low && bell && i % 2 === 0) {
    if (h.y > 200) return { x: 385, y: 180, hurry: true };
    if (Math.abs(h.x - BELL.x) < 60) return { x: bell.x - 18, y: h.y < 150 ? h.y : BELL.y + 20, hit: true, hurry: true };
  }
  if (low && f.y > 170) return { x: f.x - (Math.sign(gap) || 1) * (ROUND - 10), y: FLOOR, hit: true };
  if (h.y > ROOF_Y + 14) {
    const step = [60, 385, 710].reduce((a, b) => (Math.abs(b - h.x) < Math.abs(a - h.x) ? b : a));
    if (h.y > 184) return { x: step, y: 180, hurry: true };
    const roof = roofAt(f.x);
    return { x: Math.max(roof.x - roof.w / 2 + 16, Math.min(roof.x + roof.w / 2 - 16, h.x)), y: ROOF_Y, hurry: true };
  }
  return { x: Math.max(100, Math.min(670, f.x - (Math.sign(gap) || 1) * (ROUND - 14))), y: ROOF_Y, hit: true };
}
