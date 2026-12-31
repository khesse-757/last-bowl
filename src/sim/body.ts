import { FLOOR, type Platform } from './rooms';
import { sceneOf } from './scenes';
import { HOLE } from './scenes/kit';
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
  // bug, raccoon, rat, duster, can, flies, washer, crop
  { half: 11, high: 33 },
  { half: 11, high: 32 },
  { half: 12, high: 32 },
  { half: 14, high: 20 },
  { half: 8, high: 22 },
  { half: 13, high: 26 },
  { half: 34, high: 78 },
  { half: 46, high: 44 },
  // the hog, chopper and all
  { half: 30, high: 112 },
  // champ, porta, dog, coo, moon
  { half: 30, high: 92 },
  { half: 15, high: 50 },
  { half: 14, high: 26 },
  { half: 40, high: 58 },
  { half: 62, high: 120 },
  // lever, vent, pot, topping, pigeon, scooter, string, crate, lantern
  { half: 9, high: 26 },
  { half: 20, high: 38 },
  { half: 13, high: 22 },
  { half: 8, high: 18 },
  { half: 11, high: 14 },
  { half: 24, high: 34 },
  { half: 8, high: 70 },
  { half: 14, high: 28 },
  { half: 11, high: 26 },
  // gun, clamp, wok
  { half: 24, high: 36 },
  { half: 16, high: 34 },
  { half: 18, high: 34 },
  // an eye, and the soft side
  { half: 42, high: 56 },
  { half: 46, high: 44 },
  // a blister
  { half: 13, high: 24 },
] as const;

/** The ground at this spot. Flat, unless the scene has other ideas. */
export const floorAt = (w: World, x: number): number => sceneOf(w)?.floor?.(w, x) ?? FLOOR;

/** The toes may still be on the splinters, like at any other edge. */
const overHole = (w: World, x: number, y: number): boolean =>
  sceneOf(w)
    ?.gaps?.(w, y)
    .some((s) => Math.abs(x - s) < HOLE - 5) ?? false;

/** A platform without its holes: the pieces that are left, each with two ends. */
export function pieces(w: World, p: Platform): { x: number; y: number; w: number }[] {
  const holes = sceneOf(w)?.gaps?.(w, p.y) ?? [];
  const left: { x: number; y: number; w: number }[] = [];
  let from = p.x;
  for (const s of [...holes].sort((a, b) => a - b)) {
    left.push({ x: from, y: p.y, w: s - HOLE - from });
    from = s + HOLE;
  }
  return [...left, { x: from, y: p.y, w: p.x + p.w - from }];
}

/** What the room itself puts under you: the lane or a platform. Things that stay, like a camp, belong here. */
export function roomBelow(w: World, x: number, y: number): number {
  let best = floorAt(w, x);
  for (const p of w.room.platforms)
    if (x > p.x - 5 && x < p.x + p.w + 5 && p.y >= y - 0.01 && p.y < best && !overHole(w, x, p.y)) best = p.y;
  return best;
}

/** Everything flat you can stand on from above: the room, JARL's walls and whatever floats. */
export function groundBelow(w: World, x: number, y: number): number {
  let best = roomBelow(w, x, y);
  for (const z of w.zones) {
    if (z.kind !== ZONE.plat && z.kind !== ZONE.solid && (z.kind !== ZONE.wall || z.t < 6)) continue;
    // a shelf that fell or a ledge that crumbled holds nobody, not even in the middle
    if (z.w <= 0) continue;
    const top = z.kind === ZONE.plat ? z.y : z.y - z.h;
    if (Math.abs(x - z.x) < z.w / 2 + 5 && top >= y - 0.01 && top < best) best = top;
  }
  return best;
}

/** Where something stands when it is put down here: the room, a roof that drives, a raft. Not the top of somebody's wall. */
export function standBelow(w: World, x: number, y: number): number {
  let best = roomBelow(w, x, y);
  for (const z of w.zones) {
    if ((z.kind !== ZONE.plat && z.kind !== ZONE.solid) || z.w <= 0 || Math.abs(x - z.x) >= z.w / 2 + 6) continue;
    // a cloud or a balloon that is gone in a moment holds no tent
    if (z.kind === ZONE.plat && z.life < 60000) continue;
    const top = z.kind === ZONE.plat ? z.y : z.y - z.h;
    if (top >= y - 1.5 && top < best) best = top;
  }
  return best;
}

/** Moves a body one step and lands it. Returns the falling speed at the moment it touched down, or 0. */
export function moveBody(w: World, b: Body, half: number, dropping: boolean): number {
  const was = b.x;
  b.x = Math.max(half, Math.min(w.room.width - half, b.x + b.vx));
  if (w.room.scene) solids(w, b, half, was);
  const at = w.room.scene ? b.x : was;
  const ground = dropping ? floorAt(w, at) : groundBelow(w, at, b.y);
  b.y += b.vy;
  // downhill he keeps his feet on the street
  if (sceneOf(w)?.floor && b.grounded && b.vy >= 0 && b.vy < 1.5 && ground - b.y < 7) b.y = Math.max(b.y, ground);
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

/** Doors and fridges stop anybody who walks into their side. */
function solids(w: World, b: Body, half: number, was: number): void {
  for (const z of w.zones) {
    if (z.kind !== ZONE.solid || b.y <= z.y - z.h + 8 || b.y - 30 >= z.y) continue;
    const reach = z.w / 2 + half - 3;
    if (Math.abs(b.x - z.x) >= reach) continue;
    const side = Math.sign(was - z.x) || -1;
    b.x = z.x + side * reach;
    if (b.vx * side < 0) b.vx = 0;
  }
}

export const toward = (v: number, goal: number, by: number): number => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));

/** Floating things with an owner from here on are roofs of vehicles: solid from above, with edges to hang on to. */
export const FIRM = 20;

/** Brick is solid. Nobody drops through a roof by ducking on it, and nobody ducks through the last raft into nothing. */
export const solidUnder = (w: World, h: Hero): boolean =>
  (h.y < floorAt(w, h.x) - 260 && groundBelow(w, h.x, h.y + 4) - h.y > 260) ||
  w.zones.some((z) => z.kind === ZONE.plat && z.owner >= FIRM && Math.abs(z.y - h.y) < 2 && Math.abs(h.x - z.x) < z.w / 2 + 5) ||
  w.room.platforms.some((p) => p.look === 'brick' && Math.abs(p.y - h.y) < 2 && h.x > p.x - 5 && h.x < p.x + p.w + 5);
