import { FOE_SIZE, HERO_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { dirX, dirY } from './input';
import { gravityOf } from './jump';
import { FLOOR } from './rooms';
import { statsOf } from './stats';
import { helped } from './special';
import { ACT, AIR, FREE, HERO, ZONE, type Hero } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** What the second press in the air does. Free, and different for everyone. Returns true if something happened. */
export function freeMove(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  const wall = h.kind === HERO.spider ? wallSide(w, h) : 0;
  if (wall && h.airUsed < w.tune.air.kicks * AIR.kick) return wallKick(w, i, h, wall);
  if (h.airUsed & AIR.free) return false;
  h.airUsed |= AIR.free;
  if (h.kind === HERO.jarl) vault(w, i, h);
  else if (h.kind === HERO.spider) flick(w, i, h);
  else if (h.kind === HERO.ink) dash(w, i, h, bits);
  else stepCard(w, i, h);
  return true;
}

function begin(w: World, i: number, h: Hero, move: number, dir = h.face): void {
  Object.assign(h, { airT: 0, airMove: move, boostT: 255, canCut: 0, drop: 0, jumpBuf: 0 });
  w.emit('free', h.x, h.y, i, move, dir);
}

function rise(w: World, h: Hero, height: number): void {
  h.vy = -Math.sqrt(2 * gravityOf(statsOf(w.tune, h.kind)) * height);
}

/** The hammer hits the air so hard that the air hits back. */
function vault(w: World, i: number, h: Hero): void {
  const t = w.tune.air;
  rise(w, h, t.vaultHeight);
  begin(w, i, h, FREE.vault);
  for (const f of w.foes) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const dx = f.x - h.x;
    if (!alive(f) || Math.abs(dx) > t.vaultReach + size.half || f.y < h.y - 6 || f.y - size.high > h.y + t.vaultDepth) continue;
    const push = { push: 120, lift: 90, stunMs: 420, freezeMs: 60, shake: 3 };
    hitFoe(w, f, { damage: t.vaultDamage, dir: Math.sign(dx) || h.face, who: i, from: 'melee', ...push });
  }
}

function flick(w: World, i: number, h: Hero): void {
  rise(w, h, w.tune.air.flickHeight);
  begin(w, i, h, FREE.flick);
}

/** Which side a wall is on: the ends of the room and JARL's bricks. 0 in open air. */
export function wallSide(w: World, h: Hero): number {
  const near = 8;
  if (h.x < 24 + near) return -1;
  if (h.x > w.room.width - 24 - near) return 1;
  const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
  const bricks = w.zones.find((z) => z.kind === ZONE.wall && h.y > z.y - z.h && Math.abs(z.x - h.x) < z.w / 2 + half + near);
  return bricks ? Math.sign(bricks.x - h.x) || h.face : 0;
}

function wallKick(w: World, i: number, h: Hero, wall: number): boolean {
  h.airUsed += AIR.kick;
  rise(w, h, w.tune.air.kickHeight);
  h.vx = -wall * pps(w.tune.air.kickPush);
  h.face = -wall;
  begin(w, i, h, FREE.wallKick, -wall);
  return true;
}

/** Left, right and down steer it. Up only adds to a side, so no direction at all means straight up. */
function dash(w: World, i: number, h: Hero, bits: number): void {
  const x = dirX(bits);
  const y = dirY(bits) || (x ? 0 : -1);
  h.dashX = x;
  h.dashY = y;
  if (x) h.face = x;
  h.safe = Math.max(h.safe, steps(w.tune.air.dashMs));
  begin(w, i, h, FREE.dash, x);
}

export const dashing = (w: World, h: Hero): boolean =>
  h.airMove === FREE.dash && h.airT < steps(w.tune.air.dashMs) && (h.act === ACT.free || h.act === ACT.melee);

/** Holds a dash on its line, then lets go of most of the speed. Returns true while it lasts. */
export function stepDash(w: World, h: Hero): boolean {
  if (!dashing(w, h)) return false;
  const t = w.tune.air;
  const last = h.airT === steps(t.dashMs) - 1;
  const v = (pps(t.dashSpeed) / (h.dashX && h.dashY ? Math.SQRT2 : 1)) * (last ? t.dashKeep : 1);
  h.vx = h.dashX * v;
  h.vy = h.dashY * v;
  return true;
}

/** A card appears under his feet, and he is standing on it before he has finished thinking about it. */
function stepCard(w: World, i: number, h: Hero): void {
  const t = w.tune.air;
  const y = Math.min(h.y + 2, FLOOR - 12);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.step || z.owner !== i);
  w.zones.push({ id: w.id(), kind: ZONE.step, owner: i, x: h.x, y, w: t.cardWidth, h: 4, t: 0, life: steps(t.cardMs), hp: 0 });
  begin(w, i, h, FREE.card);
  Object.assign(h, { y, vy: 0, grounded: 1, landT: 0 });
}

/** The card a hero is standing on, if any. */
export const cardUnder = (w: World, h: Hero) =>
  w.zones.find((z) => z.kind === ZONE.step && h.y === z.y && Math.abs(h.x - z.x) < z.w / 2 + 5);

/** Landing gives everything back, except on your own card. */
export function refreshAir(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  if (!h.grounded || (!h.airUsed && h.landT)) return;
  const card = cardUnder(w, h);
  if (card && card.owner !== i && !h.landT) helped(w, card.owner, i, 'card');
  if (card?.owner !== i) h.airUsed = 0;
}
