import { SEAT } from '../sim/scenes/bikers';
import { onRoad, ROAD, roadAt } from '../sim/openRoad';
import type { Hero } from '../sim/state';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** Pixels between two pieces of the burning trail, and how many steps one of them glows. */
const PIECE = 24;
const GLOWS = 38;

const leanOf = (t: number): string =>
  t < ROAD.under ? 'air' : t < ROAD.dives ? 'up' : t < ROAD.hit ? 'down' : t >= ROAD.goes && t < ROAD.goes + 16 ? 'up' : 'go';

/** Where INK is, measured from where the sim has him: up on the saddle, and wherever the bike goes. */
export function saddleOf(h: Hero): { x: number; y: number } {
  if (!onRoad(h)) return { x: 0, y: 0 };
  const { t, face } = h;
  if (t < ROAD.under) return { x: 0, y: -SEAT * (t / ROAD.under) };
  if (t >= ROAD.off) return { x: 0, y: -SEAT * Math.max(0, 1 - ((t - ROAD.off) / 9) ** 2) };
  const up = leanOf(t) === 'up';
  return { x: face * (roadAt(t) - (up ? 9 : 4)), y: -SEAT - (up ? 4 : 0) };
}

/** The bike, and the violet line it burns into the street. All of it is read from his clock. */
export function road(h: Hero, put: Put, clip: ClipOf, alpha: number): void {
  const { t, x, y, face } = h;
  // each piece lights up when the back wheel has been there
  for (let from: number = ROAD.goes; from < Math.min(t, ROAD.home); from++) {
    const age = t - from;
    const [a, b] = [roadAt(from), roadAt(from + 1)];
    if (age > GLOWS || b < a) continue;
    for (let k = Math.ceil(a / PIECE); k * PIECE < b; k++)
      put('inktrail', frameAt(clip('inktrail', 'loop'), t + k * 5), x + face * (k * PIECE - 30), y + 2, {
        alpha: alpha * (1 - age / GLOWS),
      });
  }
  // he steps off, and it finds its own way home
  const ahead = t < ROAD.off ? roadAt(t) : (t - ROAD.off) ** 2 * 1.1;
  put('bikeink', frameAt(clip('bikeink', leanOf(t)), t * 2), x + face * ahead, y, { face, alpha });
}
