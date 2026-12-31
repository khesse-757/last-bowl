import { deckOf, NEAR, RIDE, TIRES } from '../sim/scenes/convoy';
import { FOE, MODE, ZONE, type Foe } from '../sim/state';
import type { World } from '../sim/world';

type Box = (x: number, y: number, w: number, h: number, color: number, alpha?: number) => void;

/** Where the wheels of everything on that road are, from its middle, and how far down they reach. */
export const WHEELS: Readonly<Record<number, { at: readonly number[]; r: number; foot: number }>> = {
  [RIDE.bus]: { at: [-128, 118], r: 16, foot: 244 },
  [RIDE.flatbed]: { at: [-138, -108, 92, 146], r: 13, foot: 245 },
  [RIDE.truck]: { at: [-139, 31, 173], r: 17, foot: 251 },
  [RIDE.van]: { at: [-21, 21], r: 11, foot: TIRES },
  [RIDE.catapult]: { at: [-24, 26], r: 12, foot: TIRES },
};
const HOG = { back: -40, front: 58 } as const;
const SKID = 40;

/** The dark spot a tire stands on. Without it anything on wheels hangs in the air. */
function spot(box: Box, x: number, y: number, r: number): void {
  box(x - r - 3, y - 1, r * 2 + 6, 4, 0x0a0618, 0.55);
  box(x - r + 3, y - 2, r * 2 - 6, 6, 0x0a0618, 0.6);
}

/** Everything the tires leave on the road: contact shadows, and black lines when somebody brakes. */
export function tires(w: World, box: Box): void {
  const speed = w.run.b;
  for (const z of w.zones) {
    const set = z.kind === ZONE.plat ? WHEELS[z.owner] : undefined;
    if (!set) continue;
    const wide = z.owner === RIDE.catapult ? 90 : z.w;
    box(z.x - wide / 2 + 6, set.foot - 4, wide - 12, 6, 0x0a0618, 0.4);
    for (const s of set.at) spot(box, z.x + s, set.foot, set.r);
  }
  // the whole truck brakes at the end, and everybody can see where
  if (w.run.part === 3) {
    const z = deckOf(w);
    const long = Math.min(w.run.partT * 9, 700);
    for (const s of WHEELS[RIDE.truck]!.at) skid(box, z.x + s - long, z.x + s, 250);
  }
  for (const z of w.zones) {
    if (z.kind !== ZONE.plat || (z.owner !== RIDE.bike && z.owner !== RIDE.inkBike)) continue;
    // the shadow stays on the road and gets smaller while he flies
    const r = Math.max(4, 11 - (NEAR - z.y) * 0.08);
    for (const s of [-23, 25]) spot(box, z.x + s, NEAR, r);
  }
  for (const f of w.foes) if (f.kind === FOE.scooter) for (const s of [-14, 14]) spot(box, f.x + s, NEAR, 6);
  for (const f of w.foes) if (f.kind === FOE.hog) under(box, f, speed);
}

function under(box: Box, f: Foe, speed: number): void {
  const [back, front] = [f.x + HOG.back * f.face, f.x + HOG.front * f.face];
  box(Math.min(back, front), NEAR - 1, Math.abs(front - back), 4, 0x0a0618, 0.45);
  spot(box, back, NEAR, 18);
  spot(box, front, NEAR, 14);
  // he comes out of a joust with both brakes on: the line starts under his tire and stays behind on the road
  const braked = f.mode === MODE.dazed || (f.mode === MODE.calm && f.bounces <= 1 && f.tag > 0);
  if (!braked || f.t > SKID + 90) return;
  const to = Math.max(0, f.t - SKID) * speed;
  const long = Math.min(f.t, SKID) * speed;
  for (const x of [back, front]) skid(box, x - to - long, x - to, NEAR);
}

function skid(box: Box, from: number, to: number, y: number): void {
  if (to > from) for (const [dy, alpha] of [[0, 0.75], [3, 0.5]] as const) box(from, y + dy, to - from, 2, 0x120a20, alpha); // prettier-ignore
}
