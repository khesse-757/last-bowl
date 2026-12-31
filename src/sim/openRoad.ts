import { ACT, HERO, type Hero } from './state';

/** INK's second signature, for whoever presses Special in the air. In events it has a number of its own, after the four heroes. */
export const OPEN_ROAD = 4;
/** What `combo` says while he is on it. It travels in the snapshot like any other. */
const RIDES = 9;
/** Steps: the bike is under him, it tips over, it touches the street, it leaves, it is back, and he is off it. */
export const ROAD = { under: 22, dives: 46, hit: 60, goes: 62, turns: 92, home: 124, off: 130, last: 150 } as const;
/** How far out it goes each way, before it comes back from behind. Past the edge of every screen. */
const FAR = 450;

export const startsRoad = (h: Hero): boolean => h.kind === HERO.ink && !h.grounded && (h.act === ACT.free || h.act === ACT.melee);
export const mountUp = (h: Hero): void => void Object.assign(h, { combo: RIDES, airT: 255, canCut: 0 });
export const onRoad = (h: Hero): boolean => h.kind === HERO.ink && h.act === ACT.signature && h.combo === RIDES;

/** How far ahead of where he landed the bike is. The hero himself stays there, so nobody ever rides into a hole or off the screen. */
export function roadAt(t: number): number {
  if (t < ROAD.under) return -((ROAD.under - t) ** 2) * 0.85;
  if (t < ROAD.goes) return 0;
  if (t < ROAD.turns) return FAR * ((t - ROAD.goes) / (ROAD.turns - ROAD.goes)) ** 2;
  if (t < ROAD.home) return -FAR * (1 - (t - ROAD.turns) / (ROAD.home - ROAD.turns)) ** 2;
  return 0;
}

/** Up, a beat to look at it, and down. False for as long as he has not touched the ground. */
export function flyRoad(h: Hero): boolean {
  if (h.t >= ROAD.hit) return true;
  if (h.t < ROAD.dives) h.vy = h.t < ROAD.under ? -1.9 : -0.35;
  else if (h.grounded) {
    h.t = ROAD.hit;
    return true;
  } else {
    h.t = ROAD.dives;
    h.vy = 11;
  }
  return false;
}
