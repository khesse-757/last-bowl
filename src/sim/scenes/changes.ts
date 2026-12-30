import { HERO_SIZE } from '../body';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, PICKUP } from '../state';
import type { World } from '../world';
import { LONG, POT } from './finale';
import { say, things, up } from './kit';

/** Where the old wheel has been leaning since before anybody can remember. */
export const OLD = 560;
/** Beats of each change, in steps. The drawing and the sound read the same numbers. */
export const BECOMES = { pour: 70, eyes: 170, teeth: 205, belly: 240, roar: 275 } as const;
export const SPLITS = { crash: 34, crack: 70, look: 120, fall: 160, blame: 185 } as const;
export const MELTS = { chase: 0, crash: 72, bubble: 150, warm: 185 } as const;
export const OVER = { sink: 90, cheer: 130, glow: 170, walk: 200, float: 300, dark: 350, rise: 370, eyes: 440, name: 462 } as const;

/** The Stink pours into the old wheel. It was only waiting for a body. */
export function becomes(w: World): void {
  const { partT } = w.run;
  if (partT === 30) say(w, 48);
  if (partT === BECOMES.pour) w.emit('gurgle', OLD, FLOOR - 40, -1, 60);
  if (partT === BECOMES.eyes) w.emit('hush', OLD, FLOOR - 30);
  if (partT === BECOMES.teeth) w.emit('crack', OLD, FLOOR - 20);
  if (partT === BECOMES.belly) say(w, 49);
  if (partT === BECOMES.roar) {
    w.emit('bossin', OLD, FLOOR - 30, -1, FOE.cheese);
    w.emit('shake', OLD, FLOOR, -1, 6, 0);
  }
}

/** Once too often against the wall. It looks down at itself, and it does not like what it sees. */
export function splits(w: World): void {
  const { run } = w;
  const [f] = things(w, FOE.cheese);
  if (f) {
    // the last roll goes into the nearest wall whether it wants to or not
    const wall = f.face > 0 ? 700 : 60;
    if (run.partT < SPLITS.crash) f.x += (wall - f.x) * 0.16;
    Object.assign(f, { y: FLOOR, mode: run.partT < SPLITS.crash ? MODE.act : MODE.dazed, bounces: 0 });
    if (run.partT === SPLITS.crash) {
      w.emit('slam', f.x + f.face * 22, f.y - 14, -1, 4);
      w.emit('hush', f.x, f.y);
    }
    if (run.partT === SPLITS.crack) w.emit('crack', f.x, f.y - 24);
    if (run.partT === SPLITS.look) w.emit('snap', f.x, f.y - 20);
    if (run.partT === SPLITS.fall) w.emit('split', f.x, f.y - 20);
  }
  if (run.partT === SPLITS.blame) say(w, 50);
  if (run.partT === SPLITS.blame + 40) say(w, 51);
}

/** Both of them after the same crew, from both sides. There is a pot in the way. */
export function melts(w: World): void {
  const { run } = w;
  for (const f of things(w, FOE.halfCheese)) {
    const side = f.tag ? 1 : -1;
    const u = Math.min(1, run.partT / MELTS.crash);
    // a run up along the street, and then a jump that ends in soup
    const from = POT + side * 300;
    f.x = from + (POT - from) * u;
    f.y = FLOOR - 58 * Math.max(0, u * 2 - 1) - Math.sin(Math.max(0, u * 2 - 1) * Math.PI) * 60;
    Object.assign(f, { face: -side, mode: MODE.act, vx: 0 });
  }
  if (run.partT === MELTS.crash) {
    w.foes = w.foes.filter((f) => f.kind !== FOE.halfCheese);
    w.emit('splash', POT, FLOOR - 70);
    w.emit('shake', POT, FLOOR, -1, 7, 0);
    w.emit('hush', POT, FLOOR);
  }
  if (run.partT === MELTS.bubble) w.emit('bubble', POT, FLOOR - 70);
  if (run.partT === MELTS.warm) {
    w.emit('gurgle', POT, FLOOR, -1, 40);
    say(w, 31);
  }
}

/** Everybody thinks so. Somebody even cheers. */
export function over(w: World): void {
  const { run } = w;
  const t = run.partT;
  if (t === 1) for (const h of up(w)) Object.assign(h, { vy: Math.min(0, h.vy) });
  if (t === OVER.cheer) w.emit('cheer', POT, 100);
  if (t === OVER.glow) w.emit('open', POT, FLOOR - 70);
  if (t === OVER.walk) say(w, 52);
  // whoever is closest goes and gets dinner
  const h = up(w).sort((a, b) => Math.abs(a.x - POT) - Math.abs(b.x - POT))[0];
  if (h && t > OVER.walk && t < OVER.float) {
    const to = POT - 58;
    h.face = Math.sign(to - h.x) || 1;
    if (Math.abs(to - h.x) > 3) h.x += Math.sign(to - h.x) * Math.min(2.6, Math.abs(to - h.x));
    else h.face = 1;
  }
  if (t === OVER.float) w.emit('skyhang', POT, FLOOR - 60);
  // up they go, just a little
  if (t > OVER.float && t < OVER.eyes)
    for (const o of w.heroes) if (o.on) Object.assign(o, { y: Math.max(FLOOR - 26, o.y - 0.35), vy: 0, grounded: 0, act: ACT.free });
  if (t === OVER.dark) w.emit('dark', POT, 60);
  if (t === OVER.rise) w.emit('rumble', POT, 60);
  if (t === OVER.eyes) w.emit('slam', POT, 60, -1, 5);
  if (t === OVER.name) w.emit('moonrise', POT, 80);
}

/** One slow golden thing out of a clear sky, and eight hands. */
export const CATCH = 250;
export const bowlAt = (t: number): number => Math.min(FLOOR - 58, -40 + (FLOOR - 18) * Math.min(1, t / CATCH) ** 1.15);
export function dinner(w: World): void {
  const { run } = w;
  const crew = w.heroes.filter((h) => h.on);
  if (run.partT === 1) {
    w.pickups = w.pickups.filter((p) => p.kind === PICKUP.cake);
    crew.forEach((h, n) =>
      Object.assign(h, {
        x: POT + (n - (crew.length - 1) / 2) * 44 - (crew.length === 1 ? 14 : 0),
        y: FLOOR - 120,
        vx: 0,
        vy: 0,
        grounded: 0,
        fly: 0,
        act: ACT.free,
      }),
    );
  }
  // they look up, and get under it
  for (const h of crew) {
    const half = HERO_SIZE[h.kind]?.half ?? 9;
    if (Math.abs(h.x - POT) > half + 4) h.face = Math.sign(POT - h.x);
  }
  if (run.partT === CATCH) {
    w.emit('friend', POT, FLOOR - 70);
    w.emit('feast', POT, FLOOR - 60, -1, 1);
    for (const h of crew) Object.assign(h, { act: ACT.emote, t: 0, vx: 0 });
  }
  if (run.partT === CATCH + 60) say(w, 61);
}

export const LENGTHS: Readonly<Record<number, number>> = {
  0: LONG.becomes,
  2: LONG.splits,
  4: LONG.melts,
  6: LONG.over,
  8: LONG.falls,
  10: LONG.breath,
  13: LONG.dinner,
};
