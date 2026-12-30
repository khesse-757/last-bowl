import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { ACT, SWING, ZONE, type Hero, type Zone } from './state';
import { pps, steps, type Move } from './tuning';
import { batBack } from './missiles';
import { crackle } from './thunder';
import type { World } from './world';

/** Which part of it he is in. Kept in `beat`, which only INK uses otherwise. How far he fell so far is in `charge`. */
const PART = { hang: 0, fall: 1, stuck: 2 } as const;

/** JARL hangs in the air for a beat, hammer high, and then he comes down like a building. */
export function stepSkyHammer(w: World, i: number, m: Move): void {
  const h = w.heroes[i] as Hero;
  const t = w.tune.sky;
  if (h.beat === PART.stuck) return stuck(h, m);
  if (h.beat === PART.hang) {
    h.vx *= 0.8;
    h.vy = h.t < 4 ? -1.2 : -0.35;
    // the ground came first: a short hop is still a swing
    if (h.t < steps(m.startMs) && !(h.grounded && h.t > 3)) return;
    h.beat = PART.fall;
    h.charge = 0;
    h.airUsed |= 255;
    w.emit('skyfall', h.x, h.y, i, 0, h.face);
  }
  if (h.grounded) return land(w, i, h);
  h.vx = h.vx * 0.9;
  h.vy = pps(t.fall);
  h.charge = Math.min(255, h.charge + Math.round(h.vy));
  under(w, i, h, m);
  // off the bottom of the world, or on the way for ever
  if (h.t > steps(m.startMs) + 90) Object.assign(h, { act: ACT.free, t: 0, combo: 0, beat: 0, charge: 0 });
}

/** Whoever is below him finds out first. */
function under(w: World, i: number, h: Hero, m: Move): void {
  const big = h.godT ? w.tune.god.size : 1;
  batBack(w, i, h, m.reach * big + 14, m.high, 20);
  for (const f of [...w.foes]) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (f.hits & (1 << i) || !alive(f)) continue;
    if (Math.abs(f.x - h.x - h.face * 10) > size.half + m.reach * big || f.y < h.y - m.high || f.y - size.high > h.y + 14) continue;
    f.hits |= 1 << i;
    hitFoe(w, f, { ...m, damage: m.damage * (h.godT ? w.tune.god.harder : 1), dir: Math.sign(f.x - h.x) || h.face, who: i, from: 'sky' });
    crackle(w, i, h, f);
  }
}

/** The floor takes it badly, both ways. The further he fell, the worse. */
function land(w: World, i: number, h: Hero): void {
  const t = w.tune.sky;
  const power = Math.min(1, h.charge / t.fullDrop);
  Object.assign(h, { beat: PART.stuck, t: 0, vx: 0, landT: 255, charge: Math.round(power * 100) });
  h.freeze = Math.max(h.freeze, 4);
  const reach = t.reach + t.reachMore * power;
  const life = Math.ceil(reach / pps(t.speed));
  w.zones.push({
    id: w.id(),
    kind: ZONE.quake,
    owner: i,
    x: h.x + h.face * 14,
    y: h.y,
    w: reach,
    h: 26,
    t: 0,
    life,
    hp: t.damage + t.damageMore * power,
  });
  w.emit('skyhammer', h.x + h.face * 14, h.y, i, 1 + Math.round(power * 3), h.godT ? 1 : 0);
}

/** The hammer is in the floor now, and it wants to stay there. This is the price. */
function stuck(h: Hero, m: Move): void {
  h.vx = 0;
  if (h.t >= steps(m.endMs)) Object.assign(h, { act: ACT.free, t: 0, combo: 0, beat: 0, charge: 0 });
}

/** The wave runs along the ground both ways and lifts whoever stands on it, once. */
export function stepQuake(w: World, z: Zone): void {
  const v = pps(w.tune.sky.speed);
  const from = (z.t - 1) * v;
  const to = z.t * v;
  for (const f of [...w.foes]) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const away = Math.abs(f.x - z.x);
    if (f.hits & (1 << z.owner) || !alive(f) || !f.grounded || Math.abs(f.y - z.y) > z.h) continue;
    if (away + size.half < from || away - size.half > to) continue;
    f.hits |= 1 << z.owner;
    const { push, lift, stunMs } = w.tune.sky;
    hitFoe(w, f, { damage: z.hp, dir: Math.sign(f.x - z.x) || 1, push, lift, stunMs, freezeMs: 40, who: z.owner, from: 'sky' });
  }
}

export const isSky = (h: Hero): boolean => h.act === ACT.melee && h.combo === SWING.air;
/** Which drawing: 0 and 1 hang, 2 and 3 fall, then `stuck`. */
export const skyPart = (h: Hero): number => h.beat;
