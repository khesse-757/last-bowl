import { lose } from '../../bowls';
import { hitFoe, spiceOf } from '../../combat';
import { launch } from '../../missiles';
import { FLOOR as STREET } from '../../rooms';
import { ACT, CAUSE, FOE, MISSILE, MODE, ZONE, type Hero } from '../../state';
import type { World } from '../../world';
import { arc, cakes, spawnIn, thing, things, zone, zonesOf } from '../kit';
import { fire, stepBeams } from './beam';
import { LEAP, MIDDLE, RUN, UP } from './plan';
import { chat, TALK } from './voice';
import { stepMold, swat } from './weapons';

/** The ground up here. */
const FLOOR = STREET + UP;
/** The ground is a ball. It is highest in the middle of the picture. */
export const curve = (x: number): number => FLOOR + 34 * ((x - MIDDLE) / 380) ** 2;
/** `owner` of a pit: a crater, or the eye. */
export const PIT = { crater: 0, eye: 1 } as const;
export const pits = (w: World) => zonesOf(w, ZONE.pit);
export const speedAt = (t: number): number => (t > RUN.eye + 60 ? 0 : RUN.slow + (RUN.fast - RUN.slow) * Math.min(1, t / 1200));

export const surfaceFloor = (w: World, x: number): number => (pits(w).some((z) => Math.abs(x - z.x) < z.w / 2) ? FLOOR + 400 : curve(x));

const [HOLE, GUN, ROT, ROLL, SOCKS, WIDE] = [0, 1, 2, 3, 4, 5];
/** One thing after another, each with room before it. The second half puts them closer together. */
const TRACK = [
  HOLE,
  HOLE,
  ROLL,
  GUN,
  HOLE,
  ROT,
  WIDE,
  SOCKS,
  GUN,
  HOLE,
  ROLL,
  ROT,
  HOLE,
  WIDE,
  GUN,
  SOCKS,
  HOLE,
  ROLL,
  GUN,
  WIDE,
  ROT,
  HOLE,
];

/** `a` is how far we have come, `b` where the next thing stands, `c` is when it talks, `d` counts the things. */
export function surfaceStart(w: World, fresh = true): void {
  Object.assign(w.run, { a: 0, b: 190, d: 0 });
  w.heroes.filter((h) => h.on).forEach((h, n) => {
    Object.assign(h, { vx: 0, vy: 4, grounded: 0, act: ACT.free, hp: Math.max(h.hp, 60), revive: 0, homeX: 330, homeY: curve(330) });
    if (fresh) Object.assign(h, { x: 250 + n * 40, y: FLOOR - LEAP.over, safe: 120 });
  }); // prettier-ignore
}

export function surface(w: World, inside: () => void): void {
  const { run } = w;
  const t = run.partT;
  const v = speedAt(t) * spiceOf(w).climb;
  run.a += v;
  stepMold(w);
  // whoever turns one up here hits what fired it
  stepBeams(w, (z, who) => {
    const gun = things(w, FOE.gun).find((f) => f.tag === z.owner);
    if (gun) hitFoe(w, gun, { damage: gun.hp + 1, dir: 1, push: 0, lift: 0, stunMs: 0, shake: 5, who, from: 'beam' });
  });
  // whoever is down in a hole goes along with it. The far wall never lifts him out
  for (const z of pits(w))
    for (const h of w.heroes)
      if (h.on && h.y > curve(h.x) + 8 && Math.abs(h.x - z.x) <= z.w / 2 + 2)
        h.x = Math.max(z.x - z.w / 2 + 5, Math.min(z.x + z.w / 2 - 5 - v, h.x));
  for (const z of w.zones) if (z.kind === ZONE.pit || z.kind === ZONE.mold) z.x -= v;
  for (const p of w.pickups) p.x -= v;
  for (const f of things(w, FOE.gun)) {
    // it rolls along with you until it has fired, and then it stays behind
    const x = zonesOf(w, ZONE.beam, f.tag).length ? f.x : f.x - v;
    Object.assign(f, { x, y: curve(x), vx: 0 });
    // it looks along the ground: low, so jump. It has to be in the picture first
    if (f.x < 640 && !f.rest) {
      f.rest = 1;
      fire(w, { x: f.x - 18, y: f.y - 13 }, f.tag, { x: f.x - 760, y: f.y - 13 });
    }
    f.mode = zonesOf(w, ZONE.beam, f.tag).length ? MODE.warn : MODE.calm;
  }
  w.zones = w.zones.filter((z) => (z.kind !== ZONE.pit && z.kind !== ZONE.mold) || z.x > -z.w);
  w.foes = w.foes.filter((f) => f.x > -60 && f.y < FLOOR + 160);
  w.pickups = w.pickups.filter((p) => p.x > -30);
  // by the way we have come and not by the clock, or slow would mean narrow
  if (run.a >= run.b && t < RUN.long - 160) {
    put(w, TRACK[run.d % TRACK.length]!);
    run.d++;
    run.b = run.a + Math.max(58, 104 - t * 0.026) * speedAt(t);
  }
  if (t === RUN.long) w.emit('eyeopen', 700, FLOOR);
  if (t === RUN.eye) zone(w, ZONE.pit, 1160, FLOOR, 900, 0, { owner: PIT.eye });
  const eye = pits(w).find((z) => z.owner === PIT.eye);
  // it comes to meet you, and it stops when you are over it
  if (eye && eye.x > MIDDLE + 40) eye.x -= 5;
  for (const h of w.heroes) if (h.on) light(h);
  fallers(w, !!eye);
  if (!eye) swat(w);
  chat(w, TALK.surface);
  const crew = w.heroes.filter((h) => h.on);
  if (eye && t > RUN.eye + 90 && crew.every((h) => h.y > FLOOR + 60)) inside();
}

/** You weigh a sixth of nothing up here. */
function light(h: Hero): void {
  if (!h.grounded && !h.fly && h.act !== ACT.signature) h.vy -= h.vy < 0 ? 0.075 : 0.13;
}

function put(w: World, what: number): void {
  const x = 830;
  const n = Math.floor(w.run.partT);
  if (what === HOLE || what === WIDE) {
    const wide = what === WIDE ? 130 : 78;
    zone(w, ZONE.pit, x + wide / 2, FLOOR, wide, 0, { owner: PIT.crater });
    cakes(w, arc(x - 4, FLOOR - 64, 5, wide / 4, 26));
  } else if (what === GUN) thing(w, FOE.gun, x, FLOOR, 34, 10 + (n % 5));
  else if (what === ROT) zone(w, ZONE.mold, x + 40, FLOOR, 84, 30, { hp: 9, life: 900, t: 60 });
  else if (what === ROLL) {
    for (let k = 0; k < (w.crew > 2 ? 3 : 2); k++)
      launch(w, { kind: MISSILE.curd, from: 0, x: 770 + k * 26, y: UP + 130 - k * 40, vx: -3.6 - k * 0.5, vy: 0 });
    w.emit('lob', 700, UP + 130, -1, 0, -1);
  } else for (const kind of [FOE.sock, FOE.sock, FOE.can]) spawnIn(w, kind, 740, UP + 90, -2.4 - w.rng.next(), -2);
}

function fallers(w: World, eye: boolean): void {
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    if (h.grounded && pits(w).every((z) => Math.abs(z.x - h.x) > z.w / 2 + 30))
      Object.assign(h, { homeX: Math.max(80, Math.min(560, h.x)) });
    Object.assign(h, { homeY: FLOOR - 60 });
    if (eye) return void (h.y > FLOOR + 90 && Object.assign(h, { y: FLOOR + 90, vy: 0 }));
    if (h.y > FLOOR + 90 && h.act !== ACT.signature) lose(w, i, CAUSE.fall);
  });
}
