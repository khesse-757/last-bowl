import { FIRM, HERO_SIZE, pieces } from './body';
import { BTN, dirX } from './input';
import { gravityOf } from './jump';
import { statsOf } from './stats';
import { ACT, ZONE, type Hero } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** How far above his feet a hero's hands are when he hangs. */
export const reachOf = (h: Hero): number => (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).high - 3;

/** Falling past the end of a platform with your hands at the right height is enough. Steering away is a no. */
export function tryGrab(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  if (h.act !== ACT.free || h.grounded || h.vy < 1 || h.grabT || h.fly || h.drop || bits & BTN.down) return false;
  const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
  const hands = h.y - reachOf(h);
  // the hands have to pass the edge on this very step
  const near = w.room.platforms.filter((p) => hands >= p.y - 5 && hands - h.vy <= p.y + 2);
  const roofs = w.zones
    .filter((z) => z.kind === ZONE.plat && z.owner >= FIRM && z.w > 0 && hands >= z.y - 5 && hands - h.vy <= z.y + 2)
    .map((z) => ({ x: z.x - z.w / 2, y: z.y, w: z.w }));
  for (const p of [...near.flatMap((o) => pieces(w, o)), ...roofs]) {
    for (const side of [-1, 1]) {
      const end = side < 0 ? p.x : p.x + p.w;
      const out = (h.x - end) * side;
      if (out < -10 || out > half + 5 || dirX(bits) === side) continue;
      Object.assign(h, {
        act: ACT.ledge,
        t: 0,
        combo: 0,
        crouch: 0,
        shootT: 0,
        vx: 0,
        vy: 0,
        airUsed: 0,
        airT: 255,
        boostT: 255,
        canCut: 0,
      });
      Object.assign(h, { x: end + side * (half - 1), y: p.y + reachOf(h), ledgeY: p.y, face: -side, jumpBuf: 0 });
      w.emit('grab', end, p.y, i, 0, -side);
      return true;
    }
  }
  return false;
}

/** Hanging, then one pull. `combo` is 1 during the pull. */
export function stepLedge(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const pull = steps(w.tune.air.pullMs);
  if (h.combo) {
    const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
    const u = Math.min(1, h.t / pull);
    h.y = h.ledgeY + reachOf(h) * (1 - Math.min(1, u * 1.35));
    if (u > 0.5) h.x += (h.face * (half + 6)) / (pull * 0.5);
    if (h.t < pull) return;
    Object.assign(h, { act: ACT.free, t: 0, combo: 0, y: h.ledgeY, vy: 0, grounded: 1, landT: 0 });
    return;
  }
  const dir = dirX(bits);
  if (bits & BTN.down) return letGo(h);
  if (h.jumpBuf && dir === -h.face) {
    const s = statsOf(w.tune, h.kind);
    letGo(h);
    Object.assign(h, { jumpBuf: 0, canCut: 1, face: dir, vx: dir * pps(s.run), vy: -Math.sqrt(2 * gravityOf(s) * s.jumpHeight) });
    w.emit('jump', h.x, h.y, i);
    return;
  }
  if (h.jumpBuf || (h.t > steps(w.tune.air.hangMs) && (bits & BTN.up || dir === h.face))) {
    Object.assign(h, { combo: 1, t: 0, jumpBuf: 0 });
    w.emit('pull', h.x, h.ledgeY, i, 0, h.face);
  }
}

function letGo(h: Hero): void {
  Object.assign(h, { act: ACT.free, t: 0, combo: 0, grabT: 24 });
}
