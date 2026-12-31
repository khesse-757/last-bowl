import { addCakes } from '../bowls';
import { HERO_SIZE } from '../body';
import { hurtHero } from '../combat';
import { flier } from '../enemies';
import { ACT, CAUSE, FOE, ZONE, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { RATTLE } from './doors';
import { FIXTURES, floorY, GRATES, LOOKS, type Fixture } from './escapeMap';
import { glide, spawnIn, cakes, thing, things, up, zone, zonesOf } from './kit';

/** What a floating board is, by its owner number. */
export const BOARD = { sign: 6, crumble: 7, washers: 5 } as const;
/** Steps a crumbling ledge holds after the first foot, and how long until somebody could use it again. */
export const HOLDS = 46;
const BACK = 230;

/** Brings in whatever the climbers are about to reach. */
export function furnish(w: World, top: number): void {
  const { run } = w;
  for (let f = FIXTURES[run.b]; f && floorY(f.n) > top - 330; f = FIXTURES[++run.b]) put(w, f);
}

function put(w: World, f: Fixture): void {
  const y = floorY(f.n);
  if (f.is === 'door') zone(w, ZONE.door, f.x, y, f.kind ?? 0, 0, { owner: f.look, hp: (f.dir ?? 1) * (f.twice ? 2 : 1) });
  else if (f.is === 'crumble') zone(w, ZONE.plat, f.x, y, f.w, f.w, { owner: BOARD.crumble });
  else if (f.is === 'line') zone(w, ZONE.spring, f.x, y, f.w, 6, { hp: 9.2, owner: 1 });
  else if (f.is === 'sign') zone(w, ZONE.plat, f.x, y, 78, f.far, { owner: BOARD.sign, hp: f.x });
  else if (f.is === 'washers') zone(w, ZONE.plat, f.x, y, 92, f.far, { owner: BOARD.washers, hp: f.x });
  else if (f.is === 'awning') zone(w, ZONE.spring, f.x, y + 6, 60, 9, { hp: 9.4, owner: 0 });
  else if (f.is === 'fan') zone(w, ZONE.fan, f.x, y, 40, 150, { hp: 5.4 });
  else if (f.is === 'cakes')
    cakes(
      w,
      Array.from({ length: f.count }, (_, i) => [f.x + i * 17, y - 34 - (i % 2) * 8] as const),
    );
  else if (f.is === 'gold') thing(w, FOE.crate, f.x, y, 24, f.bowl ? 2 : 1);
}

/** Grates are there from the start of their mood, so nobody can fly past one. */
export function bar(w: World): void {
  for (const g of GRATES) {
    const y = floorY(g.n);
    zone(w, ZONE.grate, 245, y, 490, 0);
    for (const x of g.crates) thing(w, FOE.crate, x, y + 24, 46, 10 + g.n);
    if (g.gold) thing(w, FOE.crate, g.gold, y + 24, 80, 100 + g.n);
  }
}

/** Nobody goes up through a grate, except where a crate used to be. */
export function grates(w: World): void {
  for (const z of zonesOf(w, ZONE.grate)) {
    for (const h of w.heroes) {
      const { high } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
      if (!h.on || h.y <= z.y + 8 || h.y - Math.min(4 + high, 48) >= z.y) continue;
      if (holeAt(z, h.x) !== null && !blockedAt(w, z, h.x)) continue;
      // the tallest of them still has to fit between two floors
      h.y = z.y + Math.min(4 + high, 48);
      if (h.vy < 0) h.vy = 0.4;
    }
  }
}
const grateOf = (z: Zone) => GRATES.find((g) => floorY(g.n) === z.y);
const spots = (z: Zone): number[] => {
  const g = grateOf(z);
  return g ? [...g.crates, ...(g.gold ? [g.gold] : [])] : [];
};
/** The middle of the gap he is under, or null. */
const holeAt = (z: Zone, x: number): number | null => spots(z).find((s) => Math.abs(s - x) < 22) ?? null;
const blockedAt = (w: World, z: Zone, x: number): boolean =>
  things(w, FOE.crate).some((f) => Math.abs(f.y - z.y - 24) < 2 && Math.abs(f.x - x) < 26);
/** Holes in the floor at this height: every crate that is gone left one. */
export function gapsAt(w: World, y: number): number[] {
  const z = GRATES.some((g) => floorY(g.n) === y) ? w.zones.find((o) => o.kind === ZONE.grate && o.y === y) : undefined;
  return z ? spots(z).filter((s) => !blockedAt(w, z, s)) : [];
}
/** For robots: a gap to go through, or the nearest thing to break. */
export function through(w: World, z: Zone, x: number): { x: number; broken: boolean } {
  const near = (a: number, b: number) => Math.abs(a - x) - Math.abs(b - x);
  const open = spots(z).filter((s) => !blockedAt(w, z, s)).sort(near)[0]; // prettier-ignore
  return open !== undefined ? { x: open, broken: true } : { x: [...spots(z)].sort(near)[0] ?? 245, broken: false };
}

/** Where a swinging board will be in a while. */
export const swingAt = (z: Zone, later: number): number => z.hp + Math.sin((z.t + later) * (z.owner === BOARD.sign ? 0.028 : 0.017)) * z.h;

/** Signs swing, washers go back and forth, old ledges give up. */
export function boards(w: World): void {
  for (const z of zonesOf(w, ZONE.plat)) {
    if (z.owner === BOARD.sign || z.owner === BOARD.washers) {
      glide(w, z, swingAt(z, 0) - z.x, 0);
    }
    if (z.owner !== BOARD.crumble) continue;
    const stood = up(w).some((h) => h.grounded && Math.abs(h.y - z.y) < 1.5 && Math.abs(h.x - z.x) < z.w / 2 + 6);
    if (z.hp || stood) z.hp++;
    if (z.hp === 1) w.emit('crumble', z.x, z.y);
    if (z.hp === HOLDS) {
      z.w = -40;
      w.emit('crumbled', z.x, z.y);
    }
    if (z.hp > BACK) Object.assign(z, { hp: 0, w: z.h });
  }
}

/** Windows. Some let somebody out, some hit you in the face, all of them rattle first. `h` counts from the first rattle. */
export function windows(w: World): void {
  for (const z of zonesOf(w, ZONE.door)) {
    const near = up(w).some((h) => h.y < z.y + 76 && h.y > z.y - 40);
    if (!z.h && !near) continue;
    z.h++;
    if (z.h === 1) w.emit('rustle', z.x, z.y - 24);
    const dir = Math.sign(z.hp) || 1;
    if (LOOKS[z.owner] === 'shutter') slap(w, z);
    else if (z.h === RATTLE || (z.h === RATTLE + 16 && Math.abs(z.hp) > 1)) {
      const f = spawnIn(w, z.w, z.x, z.y - 14, dir * 1.3, flier({ kind: z.w } as Foe) ? -0.4 : -2);
      if (f && z.w === FOE.sock) f.rest = 12;
    }
    if (z.h > 220) z.h = LOOKS[z.owner] === 'shutter' && near ? 0 : 200;
  }
}

/** Open for a moment, and whoever stands in front of it is not there any more. */
function slap(w: World, z: Zone): void {
  if (z.h !== RATTLE) return;
  w.emit('shutter', z.x, z.y - 24);
  w.heroes.forEach((h, i) => {
    if (!h.on || Math.abs(h.x - z.x) > 40 || h.y > z.y + 8 || h.y - 40 > z.y || h.y < z.y - 50) return;
    const dir = Math.sign(h.x - z.x) || (z.x < 245 ? 1 : -1);
    if (hurtHero(w, i, w.tune.scenes.shutter, dir, false, CAUSE.shutter) && h.act !== ACT.down)
      Object.assign(h, { vx: dir * 3.4, vy: -4.4 });
  });
}

/** What was in it. */
export function opened(w: World, f: Foe, who: number): void {
  if (f.kind !== FOE.crate) return;
  w.emit('cratebreak', f.x, f.y - 14, who, f.tag);
  if (f.tag === 1 || f.tag > 100) return addCakes(w, Math.max(0, who), 14);
  // the way on is up through the hole, and dinner shows it
  if (f.tag >= 10)
    return cakes(
      w,
      [-8, -36, -64].map((up) => [f.x, f.y - 24 - up - 16] as const),
    );
  if (f.tag !== 2) return;
  w.run.bowls = Math.min(9, w.run.bowls + 1);
  w.emit('bowl', f.x, f.y - 30, who, 1);
}

/** Up he goes in a bubble, to whoever is highest. A friend pops it with a jump or a swing, or it pops by itself. */
export function bubble(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  zone(w, ZONE.bubble, h.x, h.y, i, 0, { life: 60000 });
  w.emit('bubble', h.x, h.y, i);
}
export const inBubble = (w: World, i: number): boolean => w.zones.some((z) => z.kind === ZONE.bubble && z.w === i);

export function bubbles(w: World): void {
  for (const z of zonesOf(w, ZONE.bubble)) {
    const h = w.heroes[z.w];
    const friends = w.heroes.filter((o, i) => o !== h && o.on && o.act !== ACT.down && !inBubble(w, i));
    const to = friends.sort((a, b) => a.y - b.y)[0];
    if (!h?.on) z.life = 0;
    if (!h?.on || !to) {
      if (h) pop(w, z, h);
      continue;
    }
    z.x += Math.max(-4, Math.min(4, (to.x + (z.w % 2 ? 26 : -26) - z.x) * 0.06));
    z.y += Math.max(-7, Math.min(4, (to.y - 50 - z.y) * 0.07));
    Object.assign(h, { x: z.x, y: z.y, vx: 0, vy: 0, act: ACT.getUp, t: 2, grounded: 0, safe: 40, airUsed: 0 });
    const touch = friends.some((o) => Math.abs(o.x - z.x) < 40 && Math.abs(o.y - z.y) < 60 && (!o.grounded || o.act === ACT.melee));
    if ((z.t > 40 && touch) || z.t > 300) pop(w, z, h);
  }
}

function pop(w: World, z: Zone, h: Hero): void {
  z.t = z.life;
  Object.assign(h, { act: ACT.free, t: 0, vy: -5, grounded: 0, safe: 80 });
  w.emit('pop', z.x, z.y - 24, z.w);
}
