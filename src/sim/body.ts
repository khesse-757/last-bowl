import { FLOOR } from './rooms';
import { HERO, ZONE, type Hero } from './state';
import type { World } from './world';

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: number;
}

/** Half width and height of each hero, by kind. */
export const HERO_SIZE = [
  { half: 13, high: 50 },
  { half: 9, high: 44 },
  { half: 9, high: 44 },
  { half: 9, high: 44 },
] as const;

/** How tall a hero is right now. Ducking helps. */
export function heroHigh(w: World, h: Hero): number {
  if (h.crouch) return h.kind === HERO.jarl ? w.tune.crouch.jarlHigh : w.tune.crouch.coachHigh;
  return (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).high;
}

/** Half width, height and floor friction of each foe, by kind. */
export const FOE_SIZE = [
  { half: 11, high: 40 },
  { half: 9, high: 24 },
  { half: 11, high: 46 },
  { half: 25, high: 46 },
  { half: 16, high: 30 },
] as const;

/** What the room itself puts under you: the lane or a platform. Things that stay, like a camp, belong here. */
export function roomBelow(w: World, x: number, y: number): number {
  let best: number = FLOOR;
  for (const p of w.room.platforms) if (x > p.x - 5 && x < p.x + p.w + 5 && p.y >= y - 0.01 && p.y < best) best = p.y;
  return best;
}

/** Everything flat you can stand on from above: the room, JARL's walls and COACH's cards. */
export function groundBelow(w: World, x: number, y: number): number {
  let best = roomBelow(w, x, y);
  for (const z of w.zones) {
    if (z.kind !== ZONE.step && (z.kind !== ZONE.wall || z.t < 6)) continue;
    const top = z.kind === ZONE.step ? z.y : z.y - z.h;
    if (Math.abs(x - z.x) < z.w / 2 + 5 && top >= y - 0.01 && top < best) best = top;
  }
  return best;
}

/** Moves a body one step and lands it. Returns the falling speed at the moment it touched down, or 0. */
export function moveBody(w: World, b: Body, half: number, dropping: boolean): number {
  const ground = dropping ? FLOOR : groundBelow(w, b.x, b.y);
  b.x = Math.max(half, Math.min(w.room.width - half, b.x + b.vx));
  b.y += b.vy;
  if (b.vy >= 0 && b.y >= ground) {
    const speed = b.grounded ? 0 : Math.max(b.vy, 0.01);
    b.y = ground;
    b.vy = 0;
    b.grounded = 1;
    return speed;
  }
  b.grounded = 0;
  return 0;
}

export const toward = (v: number, goal: number, by: number): number => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));
