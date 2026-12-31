import { BTN } from '../../input';
import { FLOOR } from '../../rooms';
import { ACT, ZONE, type Hero, type Zone } from '../../state';
import type { World } from '../../world';
import { peace } from '../peace';
import { cakes, glide, zone, zonesOf } from '../kit';
import { FALL, LEAP, SLAB, SHAFT, UP } from './plan';
import { talk, TALK } from './voice';

/** Between the parts nobody is ever put somewhere. A piece of the street, one huge jump and a long fall take them there. */

const ease = (u: number): number => u * u * (3 - 2 * u);
const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
const near = (from: number, to: number, most: number): number => from + Math.max(-most, Math.min(most, to - from));

export const slabsOf = (w: World): Zone[] => zonesOf(w, ZONE.plat, SLAB.owner);

/** The street breaks under your feet, and the piece you stand on is the first one to go. */
export function slabs(w: World, t: number): void {
  if (t === SLAB.breaks)
    w.heroes.forEach((h, i) => {
      if (!h.on) return;
      zone(w, ZONE.plat, h.x, h.y, SLAB.wide, 8, { owner: SLAB.owner, hp: i });
      Object.assign(h, { vy: 0, grounded: 1, act: ACT.free });
      w.emit('crack', h.x, h.y);
    });
  for (const z of slabsOf(w)) {
    const h = w.heroes[z.hp];
    // while it breaks loose it stays under him, wherever he runs
    if (h?.on) Object.assign(z, { x: near(z.x, h.x, 9) });
    glide(w, z, 0, near(z.y, SLAB.high, SLAB.pace * share(t, SLAB.breaks, SLAB.breaks + 40)) - z.y);
    if (h?.on) Object.assign(h, { y: z.y, vy: 0, grounded: 1, homeX: z.x, homeY: z.y });
  }
}

/** On the way up it drifts to where the climb begins, and then it hangs there. */
export function slabsDrift(w: World): void {
  slabsOf(w).forEach((z, n) => glide(w, z, near(z.x, SLAB.spots[n] ?? 210, 2.2) - z.x, near(z.y, SLAB.high, SLAB.pace) - z.y));
}

/** Nobody steers and nobody falls down: the jump knows where it goes. */
const carried = (h: Hero): void => void Object.assign(h, { vx: 0, vy: 0, grounded: 0, fly: 0, act: ACT.free, revive: 0 });

/** `a` is where the highest of them started. How far the jump is, 0 to 1. */
export const leapAt = (t: number): number => ease(share(t, LEAP.jumps, LEAP.long));
/** How far the world has turned around them. */
export const turnAt = (t: number): number => ease(share(t, LEAP.turns, LEAP.turned)) * Math.PI;

export function leapStart(w: World): void {
  w.emit('hush', LEAP.x, UP);
  talk(w, TALK.leap[0]);
}

/** One last huge jump. In the middle of it up becomes down. */
export function leap(w: World): boolean {
  const { partT: t } = w.run;
  peace(w);
  if (t === LEAP.jumps) {
    for (const h of w.heroes) if (h.on) w.emit('slam', h.x, h.y, -1, 5);
    w.emit('hugejump', LEAP.x, LEAP.from);
  }
  if (t === LEAP.turns) w.emit('upsidedown', LEAP.x, LEAP.from);
  if (t < LEAP.jumps) return false;
  const [u, last] = [leapAt(t), leapAt(t - 1)];
  const lands = UP + FLOOR - LEAP.over;
  w.heroes.filter((h) => h.on).forEach((h, n) => {
    carried(h);
    // everybody has his own place in the row he runs in
    h.x += (250 + n * 40 - h.x) * share(t, LEAP.jumps, LEAP.long) * 0.12;
    h.y += last < 1 ? ((lands - h.y) * (u - last)) / (1 - last) : 0;
  }); // prettier-ignore
  return t >= LEAP.long;
}

export function fallStart(w: World): void {
  talk(w, TALK.fall[0]);
  w.emit('longfall', SHAFT.x, UP + FLOOR);
  // something to steer for
  for (let k = 0; k < 5; k++)
    cakes(
      w,
      [0, 1, 2, 3].map((n) => [SHAFT.x + Math.sin(k * 2.1) * 74 + n * 5 * (k % 2 ? 1 : -1), UP + 660 + k * 190 + n * 24] as const),
    );
}

/** Three seconds down a tunnel of cheese. Left and right steer. */
export function fall(w: World): boolean {
  const { partT: t } = w.run;
  peace(w);
  const v = FALL.slow + (FALL.fast - FALL.slow) * share(t, 0, 40);
  const crew = w.heroes.filter((h) => h.on);
  crew.forEach((h, n) => {
    carried(h);
    const to = (h.held & BTN.right ? 1 : 0) - (h.held & BTN.left ? 1 : 0);
    if (to) h.face = to;
    h.y += v + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.3 * (1 - share(t, 60, 90));
    h.x += to * FALL.steer * share(t, 20, 50);
    // the hole is wide, the tunnel is not
    const most = SHAFT.half - 14;
    h.x = near(h.x, Math.max(SHAFT.x - most, Math.min(SHAFT.x + most, h.x)), 4);
  });
  return crew.every((h) => h.y > FALL.until);
}
/** Out of the tunnel, into the room, at the speed they had. */
export function dropIn(w: World): void {
  w.pickups = [];
  w.heroes.filter((h) => h.on).forEach((h) => Object.assign(h, { vy: 6, homeX: 180, homeY: FLOOR, hp: Math.max(h.hp, 60) })); // prettier-ignore
}
