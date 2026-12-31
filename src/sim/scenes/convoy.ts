import { lose } from '../bowls';
import { toward } from '../body';
import { ACT, CAUSE, ZONE, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { glide, zone } from './kit';

/** The convoy stands still in the picture and the world runs past it. */
export const ROAD = 236;
/** Where tires touch: everything in the truck's lane, and whoever rides in front of it, closer to us. */
export const TIRES = 246;
export const NEAR = 262;
/** Where the one the crew stands on likes to be, and the crack to jump over. */
export const HOME = 500;
export const CRACK = 42;

/** Vehicles are floating boards, told apart by their owner. */
export const RIDE = { bus: 20, flatbed: 21, truck: 22, catapult: 23, van: 24, bike: 9, inkBike: 10, flung: 11 } as const;
export const SHAPE: Readonly<Record<number, { w: number; y: number }>> = {
  [RIDE.bus]: { w: 360, y: 180 },
  [RIDE.flatbed]: { w: 350, y: 196 },
  [RIDE.truck]: { w: 410, y: 188 },
  [RIDE.van]: { w: 74, y: 200 },
};
/** The cab at the front of the truck. It is a wall, and dinner sits in it. */
export const CAB = 72;
export const ORDER = [RIDE.bus, RIDE.flatbed, RIDE.truck] as const;

export const rideOf = (w: World, owner: number): Zone | undefined => w.zones.find((z) => z.kind === ZONE.plat && z.owner === owner);
export const add = (w: World, owner: number, x: number): Zone => {
  const { w: wide, y } = SHAPE[owner]!;
  return zone(w, ZONE.plat, x, y, wide, 6, { owner });
};
/** What the crew should be standing on, and what it has to get to when that one gives up. */
export const deckOf = (w: World): Zone => rideOf(w, ORDER[Math.min(2, w.run.part)]!) ?? ({ x: HOME, y: 188, w: 400 } as Zone);
export const ahead = (w: World): Zone | undefined => (w.run.part < 2 ? rideOf(w, ORDER[w.run.part + 1]!) : undefined);
export const left = (z: Zone): number => z.x - z.w / 2;
/** On the truck the cab is in the way. */
export const right = (z: Zone): number => z.x + z.w / 2 - (z.owner === RIDE.truck ? CAB : 0);

/** Moves a vehicle, everybody on it, and whoever hangs from its edge. */
export function drive(w: World, z: Zone, to: number, most: number): void {
  const dx = Math.max(-most, Math.min(most, to - z.x));
  for (const h of w.heroes)
    if (h.on && h.act === ACT.ledge && Math.abs(h.ledgeY - z.y) < 1 && Math.abs(h.x - z.x) < z.w / 2 + 20) h.x += dx;
  glide(w, z, dx, 0);
}

/** The cab stops everybody, and a hit never carries anybody over an edge. Walking off is your own idea. */
export function rails(w: World): void {
  const truck = rideOf(w, RIDE.truck);
  for (const h of w.heroes) {
    if (!h.on) continue;
    const z = w.zones.find((o) => o.kind === ZONE.plat && SHAPE[o.owner] && Math.abs(h.y - o.y) < 40 && Math.abs(h.x - o.x) < o.w / 2 + 6);
    if (z && h.y <= z.y + 1 && (h.act === ACT.hurt || h.act === ACT.melee || h.act === ACT.support || h.act === ACT.down))
      h.x = Math.max(left(z) + 6, Math.min(right(z) - 6, h.x));
    if (truck && h.x > right(truck) - 8 && h.x < truck.x + truck.w / 2 && h.y > truck.y - 62) h.x = right(truck) - 8;
  }
  for (const f of w.foes) if (truck && f.y > truck.y - 60 && f.y <= truck.y + 1 && f.x > right(truck) - 10) f.x = right(truck) - 10;
}

/** Off is off. Asphalt at this speed is a bowl, and the next breath is on the right vehicle. */
export function asphalt(w: World): void {
  const z = goal(w);
  w.heroes.forEach((h: Hero, i) => {
    if (!h.on) return;
    Object.assign(h, { homeX: Math.max(left(z) + 30, Math.min(right(z) - 30, z.x - 60 + i * 30)), homeY: z.y });
    // nobody's own Special carries him off the roof, and out of the saddle it takes him up there
    if (h.act === ACT.signature) {
      h.x = Math.max(left(z) + 14, Math.min(right(z) - 14, h.x));
      if (h.y > z.y) Object.assign(h, { y: z.y, vy: 0 });
    }
    if (!h.grounded || h.y < ROAD - 3 || h.act === ACT.ledge) return;
    w.emit('splash', h.x, h.y, i);
    lose(w, i, CAUSE.road);
  });
}

/** How many steps before the end a vehicle starts to give up. */
export const GIVES = 330;
/** When the bus and the flatbed are done for. */
export const ENDS = [2600, 2400] as const;
export const givesUp = (w: World): boolean => w.run.part < 2 && w.run.partT > ENDS[w.run.part]! - GIVES;
/** Where a lost hero comes back, and where robots go. */
export const goal = (w: World): Zone => (givesUp(w) ? (ahead(w) ?? deckOf(w)) : deckOf(w));

/** The next one lets itself be caught, the old one smokes, and then falls behind with whoever is still on it. True when the crew has moved on. */
export function traffic(w: World): boolean {
  const { run } = w;
  const deck = deckOf(w);
  // the truck is the last one: while it brakes nobody leaves it behind
  const old = run.part && run.part < 3 ? rideOf(w, ORDER[run.part - 1]!) : undefined;
  if (old) {
    old.hp = toward(old.hp, 5, 0.05);
    drive(w, old, -400, old.hp);
    if (old.x + old.w / 2 < -20) w.zones = w.zones.filter((z) => z !== old);
  }
  const end = ENDS[run.part];
  if (end === undefined || run.partT < end - 560) {
    drive(w, deck, HOME + Math.sin(run.t * 0.012) * 14, 2.6);
    return false;
  }
  const next = ahead(w) ?? add(w, ORDER[run.part + 1]!, 1460);
  const spot = deck.x + deck.w / 2 + CRACK + next.w / 2;
  drive(w, next, spot, Math.max(0.8, Math.min(3.4, Math.abs(spot - next.x) * 0.03)));
  if (run.partT === end - GIVES) w.emit('rumble', deck.x, deck.y);
  if (run.partT > end - GIVES && run.partT % 40 === 0) w.emit('crash', left(deck) + ((run.partT * 7) % (deck.w - 60)) + 30, deck.y - 4);
  return run.partT >= end;
}
