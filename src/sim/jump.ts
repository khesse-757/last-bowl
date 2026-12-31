import { freeMove } from './air';
import { floorAt, groundBelow, solidUnder } from './body';
import { hitFoe } from './combat';
import { BTN, dirX } from './input';
import { statsOf } from './stats';
import { AIR, MODE, type Hero } from './state';
import { pps, steps, type HeroStats } from './tuning';
import type { World } from './world';

/** Gravity per step that makes a full jump exactly as high and as long as its tuning says. */
export function gravityOf(s: HeroStats): number {
  const time = Math.max(1, steps(s.jumpMs));
  return (2 * s.jumpHeight) / (time * time);
}

/** Jump from the ground, drop through a platform, then the free move and the boost in the air. Returns true if anything happened. */
export function tryJump(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  if (!h.jumpBuf) return false;
  const s = statsOf(w.tune, h.kind);
  if (h.grounded && bits & BTN.down && h.y < floorAt(w, h.x) - 1 && !solidUnder(w, h)) {
    h.drop = 10;
    h.grabT = 40;
    h.jumpBuf = h.grounded = h.ledge = h.crouch = 0;
    return true;
  }
  if (h.grounded || h.ledge > 0) {
    h.vy = -Math.sqrt(2 * gravityOf(s) * s.jumpHeight);
    h.jumpBuf = h.ledge = h.grounded = 0;
    h.canCut = 1;
    h.crouch = 0;
    w.emit('jump', h.x, h.y, i);
    return true;
  }
  // a press just above the ground means "jump again", not "waste it in the air"
  const room = groundBelow(w, h.x, h.y) - h.y;
  if (h.vy > 0 && room < h.vy * Math.min(h.jumpBuf, 4) + 3) return false;
  // off the cards and into the next jump. With none left he just stays on them
  if (freeMove(w, i, bits)) return !(h.fly = 0);
  h.jumpBuf = 0;
  if (h.airUsed & AIR.boost) return false;
  if (h.gas < w.tune.gas.boostCost) {
    w.emit('toot', h.x, h.y - 14, i);
    return false;
  }
  boost(w, i, dirX(bits));
  return true;
}

/** The best button in the game: up you go, and everything under you learns why. */
export function boost(w: World, i: number, dir: number): void {
  const h = w.heroes[i] as Hero;
  const s = statsOf(w.tune, h.kind);
  const g = w.tune.gas;
  h.gas -= g.boostCost;
  h.airUsed |= AIR.boost;
  h.airT = 255;
  h.fly = 0;
  h.vy = -Math.sqrt(2 * gravityOf(s) * s.boostHeight);
  if (dir) h.vx = dir * Math.max(Math.abs(h.vx), pps(s.boostPush));
  h.canCut = h.drop = 0;
  h.boostT = 0;
  h.act = 0;
  h.safe = Math.max(h.safe, 12);
  const y = h.y - 8;
  const size = 0.8 * (1 + h.garlic * w.tune.toppings.garlicSize);
  const bite = 1 + h.garlic * w.tune.toppings.garlicBite;
  const count = Math.round(g.boostPuffs);
  for (let n = 0; n < count; n++) {
    const a = Math.PI * (0.06 + (0.88 * n) / Math.max(1, count - 1));
    const v = 1.5 + w.rng.next() * 1.7;
    w.gas.emit(h.x + Math.cos(a) * 9, y + Math.sin(a) * 5, Math.cos(a) * v * 1.35 - dir * 0.8, Math.sin(a) * v, h.kind, size, i, bite);
  }
  w.fog.punch(h.x, y, g.boostFogHole * (1 + h.garlic * w.tune.toppings.garlicSize), 1);
  for (const f of w.foes) {
    if (f.cling === i + 1) {
      f.cling = 0;
      f.mode = MODE.thrown;
    }
    const [dx, dy] = [f.x - h.x, f.y - 12 - y];
    if (Math.hypot(dx, dy) > 44) continue;
    hitFoe(w, f, { damage: 5, dir: Math.sign(dx) || 1, push: 150, lift: 130, stunMs: 400, who: i, from: 'gas' });
  }
  w.emit('boost', h.x, h.y - 6, i, g.boostShake, dir);
}
