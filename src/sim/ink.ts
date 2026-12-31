import { FIRM, FOE_SIZE, standBelow } from './body';
import { alive, hitFoe } from './combat';
import { BTN } from './input';
import { shoot } from './shots';
import { ACT, ZONE, type Foe, type Hero, type Shot, type Zone } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** 0 for a tap, 1 for half a charge, 2 for a full one. */
export function blastSize(w: World, charge: number): number {
  const t = w.tune.blast;
  return charge >= steps(t.fullMs) ? 2 : charge >= steps(t.mediumMs) ? 1 : 0;
}

/** Hold Shoot to charge, let go to fire. A tap is a small one. */
export function chargeShot(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (bits & BTN.shoot) {
    h.charge = Math.min(255, h.charge + 1);
    h.shootBuf = 0;
    const full = steps(w.tune.blast.fullMs);
    // it hums while it grows, and higher and higher
    if (h.charge > 9 && h.charge % 6 === 0) w.emit('hum', h.x, h.y - 24, i, Math.min(100, Math.round((h.charge / full) * 100)), h.face);
    if (h.charge === full) w.emit('charged', h.x, h.y - 24, i, 0, h.face);
    return;
  }
  if (!h.charge && !h.shootBuf) return;
  // still cooling down: keep it ready
  if (h.shootT > 10) return;
  const size = blastSize(w, h.charge);
  shoot(w, i, bits);
  h.charge = 0;
  if (size) recoil(w, i, h, size);
}

/** What leaves that hard pushes back. */
function recoil(w: World, i: number, h: Hero, size: number): void {
  const up = h.aimY < 0 && !h.aimX;
  if (!up) h.vx = -h.face * pps(w.tune.blast.kick[size] ?? 0);
  w.emit('boom', h.x + (up ? 0 : h.face * 24), h.y - (h.crouch ? 13 : up ? 44 : 24), i, size, h.face);
  if (size === 2) w.emit('shake', h.x, h.y, i, 5, -h.face);
}

/** A small blast stops at the first foe, a full one goes through a few. */
export function burst(w: World, s: Shot, f: Foe, dir: number): void {
  const t = w.tune.blast;
  const full = s.look === 2;
  s.last = f.id;
  s.roll--;
  if (s.look) w.emit('boomhit', s.x, s.y, s.owner, s.look, dir);
  hitFoe(w, f, {
    damage: [t.small, t.medium, t.full][s.look] ?? t.small,
    dir,
    push: full ? t.fullPush : t.push,
    lift: full ? 150 : 0,
    stunMs: full ? 600 : 160,
    freezeMs: [20, 40, 70][s.look] ?? 20,
    shake: full ? 3 : 0,
    who: s.owner,
    from: 'shot',
  });
}

/** The tattoos lift off his arm: a crane, a tiger and a storm of petals. */
export function wakeInk(w: World, i: number, h: Hero): void {
  if (h.t === 14) {
    const life = steps(w.tune.living.lastMs);
    w.zones = w.zones.filter((z) => z.kind < ZONE.crane || z.owner !== i);
    for (const [kind, y] of [
      [ZONE.crane, h.y - 60],
      [ZONE.tiger, h.y],
      [ZONE.petals, h.y],
    ] as const)
      // prettier-ignore
      w.zones.push({ id: w.id(), kind, owner: i, x: h.x + h.face * (kind === ZONE.tiger ? 20 : 0), y, w: 0, h: 0, t: 0, life, hp: h.face });
    w.emit('ink', h.x, h.y - 26, i, 0, h.face);
  }
  if (h.t >= 30) h.act = ACT.free;
}

/** For these three, `w` counts down to the next hit and `h` to the end of a pounce. */
export function stepLiving(w: World, z: Zone): void {
  const h = w.heroes[z.owner] as Hero;
  if (z.w > 0) z.w--;
  if (z.h > 0) z.h--;
  if (h.act === ACT.down) z.life = Math.min(z.life, z.t + 20);
  if (z.kind === ZONE.petals) petals(w, z, h);
  else if (z.kind === ZONE.tiger) tiger(w, z, h);
  else crane(w, z, h);
}

function prey(w: World, x: number, y: number, range: number): Foe | undefined {
  let best: Foe | undefined;
  let near = range;
  for (const f of w.foes) {
    const d = Math.hypot(f.x - x, (f.y - y) * 0.5);
    if (alive(f) && f.hp > 0 && d < near) [best, near] = [f, d];
  }
  return best;
}

function bite(w: World, z: Zone, f: Foe, damage: number, push: number, lift: number): void {
  const dir = Math.sign(f.x - z.x) || z.hp;
  hitFoe(w, f, { damage, dir, push, lift, stunMs: 300, who: z.owner, from: 'support', freezeMs: 30 });
  w.emit('inkhit', f.x, f.y - 18, z.owner, z.kind, dir);
}

/** They stay around him and sting whoever comes close. */
function petals(w: World, z: Zone, h: Hero): void {
  const t = w.tune.living;
  z.x = h.x;
  z.y = h.y;
  if (z.w > 0) return;
  for (const f of w.foes) {
    if (!alive(f) || Math.hypot(f.x - z.x, f.y - z.y) > t.petalsReach) continue;
    z.w = steps(t.petalsMs);
    bite(w, z, f, t.petals, 60, 0);
  }
}

/** Runs down the nearest foe and swipes. With nobody around it trots at his heel. */
function tiger(w: World, z: Zone, h: Hero): void {
  const t = w.tune.living;
  // he runs on whatever INK runs on, up onto it and down from it
  const ground = standBelow(w, z.x, Math.min(z.y, h.grounded ? h.y : z.y) - 1);
  z.y = ground < z.y ? Math.max(ground, z.y - 9) : Math.min(ground, z.y + 7);
  const f = prey(w, z.x, z.y, t.range);
  const goal = f ? f.x : h.x - h.face * 34;
  const gap = goal - z.x;
  const reach = f ? (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).half + 14 : 6;
  if (Math.abs(gap) > reach) {
    z.hp = Math.sign(gap);
    // no cat walks off a truck
    if (standBelow(w, z.x + z.hp * 12, z.y - 1) - z.y > 60 || w.zones.some((o) => o.owner >= FIRM && o.kind === ZONE.plat && onEdge(z, o)))
      return;
    z.x += z.hp * Math.min(Math.abs(gap), pps(t.tigerSpeed));
  } else if (f && z.w <= 0 && f.y > z.y - 60 && f.y < z.y + 70) {
    z.hp = Math.sign(gap) || z.hp;
    z.w = steps(t.tigerMs);
    z.h = 16;
    bite(w, z, f, t.tiger, 110, 110);
  }
}

/** The next step would be over the edge of a roof that drives. */
const onEdge = (z: Zone, roof: Zone): boolean =>
  Math.abs(z.y - roof.y) < 2 && Math.abs(z.x - roof.x) < roof.w / 2 + 6 && Math.abs(z.x + z.hp * 5 - roof.x) > roof.w / 2 - 4;

/** Circles above him, then dives. */
function crane(w: World, z: Zone, h: Hero): void {
  const t = w.tune.living;
  const f = z.w <= 0 ? prey(w, h.x, h.y, t.range) : undefined;
  const home = [h.x - h.face * 22 + Math.sin(z.t * 0.05) * 20, Math.max(60, h.y - 72 + Math.sin(z.t * 0.09) * 5)] as const;
  const [x, y] = f ? [f.x, f.y - (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high * 0.6] : home;
  const d = Math.hypot(x - z.x, y - z.y) || 1;
  const v = Math.min(d, f ? 6 : 3.2);
  z.x += ((x - z.x) / d) * v;
  z.y += ((y - z.y) / d) * v;
  if (Math.abs(x - z.x) > 2) z.hp = Math.sign(x - z.x);
  if (f) z.h = 4;
  if (!f || d > 14) return;
  z.w = steps(t.craneMs);
  bite(w, z, f, t.crane, 40, 60);
}
