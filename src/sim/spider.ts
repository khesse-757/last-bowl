import { FOE_SIZE, roomBelow, toward } from './body';
import { alive, hitFoe } from './combat';
import { BTN, dirX } from './input';
import { gravityOf } from './jump';
import { leash } from './leash';
import { shoot, aimAt } from './shots';
import { helped } from './special';
import { statsOf } from './stats';
import { ACT, ZONE, type Foe, type Hero, type Shot, type Zone } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** The ball bends: it leaves high and comes back down, and leans a little toward whoever is next. */
export function curl(w: World, s: Shot): void {
  const t = w.tune.ball;
  const next = nearestFoe(w, s, t.range);
  if (s.low) return;
  s.vy += t.curl / 16;
  if (!next || s.t < 6) return;
  const goal = aimAt(s, next) - s.y;
  s.vy = toward(s.vy, Math.max(-5, Math.min(5, goal / 8)), 0.42);
}

function nearestFoe(w: World, s: Shot, range: number): Foe | undefined {
  let best: Foe | undefined;
  let near = range;
  for (const f of w.foes) {
    const back = (f.x - s.x) * s.vx < 0;
    // off a foe it may come back, but it would rather go on. Before that it only flies forward
    const d = Math.hypot(f.x - s.x, aimAt(s, f) - s.y) * (back ? 2.8 : 1);
    if (alive(f) && f.id !== s.last && !(back && !s.last) && d < near) [best, near] = [f, d];
  }
  return best;
}

/** Hits one, then flies on to the next. With nobody else around it pops up and drops. Returns true when it is done. */
export function kickOn(w: World, s: Shot, f: Foe, dir: number): boolean {
  const t = w.tune.ball;
  const { damage, push, stunMs, freezeMs } = t;
  hitFoe(w, f, { damage, dir, push, lift: 0, stunMs, freezeMs, who: s.owner, from: 'shot' });
  s.last = f.id;
  s.t = 0;
  if (!s.roll) return true;
  s.roll--;
  const next = nearestFoe(w, s, t.range);
  const v = pps(t.speed);
  if (next) {
    const a = Math.atan2(aimAt(s, next) - s.y, next.x - s.x);
    s.vx = Math.cos(a) * v;
    s.vy = Math.sin(a) * v - (s.low ? 0 : t.curl * 0.6);
    w.emit('bounce', s.x, s.y, s.owner, s.roll, Math.sign(s.vx));
    return false;
  }
  s.roll = 0;
  s.low = 0;
  s.vx = -dir * v * 0.35;
  s.vy = -3.4;
  s.t = steps(t.lifeMs) - 34;
  return false;
}

/** One whistle, and a red convertible comes from behind him. */
export function callCar(w: World, i: number, h: Hero): void {
  const c = w.tune.car;
  if (h.t === 1) w.emit('car', h.x, h.y - 40, i, 0, h.face);
  if (h.t === 22) {
    const x = Math.max(-60, Math.min(w.room.width + 60, h.x - h.face * 330));
    const life = (w.room.width + 400) / pps(c.speed);
    w.zones.push({ id: w.id(), kind: ZONE.car, owner: i, x, y: roomBelow(w, h.x, h.y), w: c.width, h: c.height, t: 0, life, hp: h.face });
    for (const f of w.foes) f.hits &= ~(16 << i);
  }
  if (h.t >= 34) h.act = ACT.free;
}

export function stepCar(w: World, z: Zone): void {
  const c = w.tune.car;
  z.x += z.hp * pps(c.speed);
  if (z.x < -90 || z.x > w.room.width + 90) z.life = 0;
  const bit = 16 << z.owner;
  for (const f of w.foes) {
    const { half } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (f.hits & bit || !alive(f) || Math.abs(f.x - z.x) > z.w / 2 + half || f.y < z.y - z.h || f.y > z.y + 8) continue;
    f.hits |= bit;
    hitFoe(w, f, {
      damage: c.damage,
      dir: z.hp,
      push: c.push,
      lift: c.lift,
      stunMs: 700,
      who: z.owner,
      from: 'support',
      freezeMs: 60,
      shake: 4,
    });
    w.emit('carhit', f.x, f.y - 20, z.owner, 0, z.hp);
  }
  // driving through perfume is what windows are for
  for (const s of w.zones) if (s.kind === ZONE.scent && Math.abs(s.x - z.x) < z.w / 2) s.life = 0;
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act !== ACT.free || h.ride === z.id || z.t < 4) return;
    if (riders(w, z.id) > 3 || Math.abs(h.x - z.x) > z.w / 2 - 6 || h.y < z.y - z.h - 6 || h.y > z.y + 2) return;
    Object.assign(h, { act: ACT.ride, t: 0, ride: z.id, combo: riders(w, z.id), vx: 0, vy: 0, crouch: 0, airUsed: 0, face: z.hp });
    helped(w, z.owner, i, 'ride');
    w.emit('ride', h.x, h.y - 30, i, z.owner, z.hp);
  });
}

const riders = (w: World, id: number): number => w.heroes.filter((h) => h.on && h.act === ACT.ride && h.ride === id).length;

/** In the car you are safe and may shoot. Jump gets you out early, otherwise he drops you off. */
export function stepRide(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const car = w.zones.find((z) => z.id === h.ride);
  let edge = !car || car.x < 60 || car.x > w.room.width - 60;
  h.safe = Math.max(h.safe, 20);
  if (car) {
    h.x = car.x - car.hp * (h.combo - 1) * w.tune.car.seat;
    h.y = car.y - 9;
    h.face = dirX(bits) || h.face;
    // a friend on the same screen cannot keep up with a car, so this is his stop
    if (leash(w, i)) edge = true;
  }
  if (h.jumpBuf || (edge && (h.t > 20 || car)) || h.t > steps(w.tune.car.rideMs)) {
    const s = statsOf(w.tune, h.kind);
    h.x = Math.max(24, Math.min(w.room.width - 24, h.x));
    Object.assign(h, {
      act: ACT.free,
      t: 0,
      combo: 0,
      jumpBuf: 0,
      grounded: 0,
      canCut: 0,
      vx: (car?.hp ?? h.face) * 2,
      vy: -Math.sqrt(2 * gravityOf(s) * 40),
    });
    w.emit('jump', h.x, h.y, i);
  } else if (bits & BTN.shoot && h.kind !== 2) shoot(w, i, bits & ~BTN.down);
}
