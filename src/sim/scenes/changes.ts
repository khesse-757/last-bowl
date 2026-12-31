import { HERO_SIZE } from '../body';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, PICKUP } from '../state';
import type { World } from '../world';
import { DOWN, LONG, POT, STEP } from './finale';
import { floatsCome } from './fondue';
import { ROOF_Y, streetFurniture } from './halves';
import { say, things, up } from './kit';

/** Where the old wheel has been leaning since before anybody can remember. */
export const OLD = 560;
/** Beats of each change, in steps. The drawing and the sound read the same numbers. */
export const BECOMES = { pour: 70, eyes: 170, teeth: 205, belly: 240, roar: 275 } as const;
export const SPLITS = { crash: 34, crack: 70, look: 120, fall: 160, blame: 185, pot: 200, lands: 228, off: 250 } as const;
export const MELTS = { chase: 0, crash: 72, bubble: 150, warm: 185 } as const;
export const OVER = { sink: 90, cheer: 130, glow: 170, walk: 200, float: 300 } as const;

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
const ease = (u: number): number => u * u * (3 - 2 * u);
/** How far the pot is off the street: it drops in from the sky, and it goes back there when something pulls hard enough. */
export const potUp = (part: number, t: number): number =>
  part === STEP.splits
    ? (share(t, SPLITS.pot, SPLITS.lands) ** 2 - 1) * 320
    : part === STEP.rises
      ? // the bowl is gone, and when the moon is close enough the pot goes, too
        Math.max(0, t - 330) ** 2 * -0.05 - (t > 250 && t < 330 ? t % 4 : 0)
      : 0;
/** Where each half is. First they fall apart, and then one goes along the street and the one with the bowl goes up on the roof, to where the next fight finds them. */
export function halfAt(t: number, f: { x: number; face: number }, side: number): { x: number; y: number } {
  const u = ease(share(t, SPLITS.fall, SPLITS.fall + 24));
  const off = ease(share(t, SPLITS.off, LONG.splits));
  const x = f.x + side * 34 * u - f.face * 20 * u;
  return { x: x + ((side < 0 ? 300 : 560) - x) * off, y: side < 0 ? FLOOR : FLOOR - (FLOOR - ROOF_Y) * off - Math.sin(off * Math.PI) * 50 };
}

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
  // the next course: a pot out of the sky, and something to climb on
  if (run.partT === SPLITS.pot) streetFurniture(w);
  if (run.partT === SPLITS.lands) w.emit('slam', POT, FLOOR, -1, 5);
  if (run.partT === SPLITS.off) w.emit('hop', 560, FLOOR, -1, 2);
}

/** Both of them after the same crew, from both sides. There is a pot in the way. */
export function melts(w: World): void {
  const { run } = w;
  for (const f of things(w, FOE.halfCheese)) {
    const side = f.tag ? 1 : -1;
    const u = Math.min(1, run.partT / MELTS.crash);
    // a run up along the street, and then a jump that ends in soup
    // from wherever the last hit found them
    const left = Math.max(1, MELTS.crash - run.partT + 1);
    const back = run.partT < 24 && Math.abs(f.x - POT) < 150 ? side * 4.4 : 0;
    f.x += back || (POT - f.x) / left;
    const high = FLOOR - 58 * Math.max(0, u * 2 - 1) - Math.sin(Math.max(0, u * 2 - 1) * Math.PI) * 60;
    f.y += Math.max(-7, Math.min(7, high - f.y));
    Object.assign(f, { face: -side, mode: MODE.act, vx: 0 });
  }
  if (run.partT === MELTS.crash) {
    w.foes = w.foes.filter((f) => f.kind !== FOE.halfCheese);
    w.emit('splash', POT, FLOOR - 70);
    w.emit('shake', POT, FLOOR, -1, 7, 0);
    w.emit('hush', POT, FLOOR);
  }
  if (run.partT === MELTS.bubble) w.emit('bubble', POT, FLOOR - 70);
  if (run.partT >= MELTS.warm) floatsCome(w, run.partT - MELTS.warm, LONG.melts - MELTS.warm);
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
}

/** One slow golden thing out of a clear sky, and eight hands. */
export const CATCH = DOWN.lands + 268;
export const bowlAt = (t: number): number =>
  Math.min(FLOOR - 58, -60 + (FLOOR + 2) * Math.max(0, Math.min(1, (t - DOWN.lands) / (CATCH - DOWN.lands))) ** 1.15);
/** What was inside all that cheese. First it is only a crumb, then it has eyes, and then it waits for somebody to yell. */
export const LITTLE = { x: POT + 92, opens: CATCH + 104, looks: CATCH + 126, braces: CATCH + 220 } as const;
export function dinner(w: World): void {
  const { run } = w;
  const crew = w.heroes.filter((h) => h.on);
  if (run.partT === 1) w.pickups = w.pickups.filter((p) => p.kind === PICKUP.cake);
  // out through the top of it, and then a long way down to where it all began
  if (run.partT <= DOWN.lands) {
    const t = run.partT;
    const [up, down] = [ease(share(t, DOWN.breaks, DOWN.high)), share(t, DOWN.high, DOWN.lands) ** 1.35];
    const [was, fell] = [ease(share(t - 1, DOWN.breaks, DOWN.high)), share(t - 1, DOWN.high, DOWN.lands) ** 1.35];
    crew.forEach((h, n) => {
      const x = POT + (n - (crew.length - 1) / 2) * 44 - (crew.length === 1 ? 14 : 0);
      if (up < 1 || was < 1) h.y += was < 1 ? ((DOWN.top - h.y) * (up - was)) / (1 - was) : 0;
      else h.y += fell < 1 ? ((FLOOR - h.y) * (down - fell)) / (1 - fell) : 0;
      Object.assign(h, { x: h.x + (x - h.x) * 0.06, vx: 0, vy: down ? 4 : 0, grounded: t < DOWN.lands ? 0 : 1, fly: 0, act: ACT.free });
    });
    if (run.partT === DOWN.lands) for (const h of crew) w.emit('slam', h.x, FLOOR, -1, 2);
  }
  // they look up, and get under it
  for (const h of crew) {
    const half = HERO_SIZE[h.kind]?.half ?? 9;
    const at = run.partT > LITTLE.looks ? LITTLE.x : POT;
    if (Math.abs(h.x - at) > half + 4) h.face = Math.sign(at - h.x);
  }
  if (run.partT === CATCH) {
    w.emit('friend', POT, FLOOR - 70);
    w.emit('feast', POT, FLOOR - 60, -1, 1);
    for (const h of crew) Object.assign(h, { act: ACT.free, t: 0, vx: 0 });
  }
  if (run.partT === CATCH + 60) say(w, 61);
  if (run.partT === LITTLE.opens) w.emit('moldclear', LITTLE.x, FLOOR - 14);
  if (run.partT === LITTLE.braces) w.emit('littleone', LITTLE.x, FLOOR - 20);
}

export const LENGTHS: Readonly<Record<number, number>> = {
  [STEP.becomes]: LONG.becomes,
  [STEP.splits]: LONG.splits,
  [STEP.melts]: LONG.melts,
  [STEP.over]: LONG.over,
  [STEP.rises]: LONG.rises,
  [STEP.breath]: LONG.breath,
  [STEP.dinner]: LONG.dinner,
};
