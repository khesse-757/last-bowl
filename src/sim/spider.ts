import { FOE_SIZE, standBelow } from './body';
import { alive, hitFoe } from './combat';
import { BTN, dirX } from './input';
import { gravityOf } from './jump';
import { leash } from './leash';
import { steer } from './scenes/bikers';
import { deckOf, left, right } from './scenes/convoy';
import { RUSH } from './scenes/rooms';
import { swing } from './scenes/swing';
import { shoot } from './shots';
import { helped } from './special';
import { statsOf } from './stats';
import { ACT, HERO, ZONE, type Hero, type Zone } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** One whistle, and a red convertible comes from behind him. */
export function callCar(w: World, i: number, h: Hero): void {
  const c = w.tune.car;
  if (h.t === 1) w.emit('car', h.x, h.y - 40, i, 0, h.face);
  if (h.t === 22) {
    const x = Math.max(-60, Math.min(w.room.width + 60, h.x - h.face * 330));
    const life = (w.room.width + 400) / pps(c.speed);
    w.zones.push({
      id: w.id(),
      kind: ZONE.car,
      owner: i,
      x,
      y: w.room.scene ? Math.min(standBelow(w, x, h.y - 4), h.y + 60) : standBelow(w, h.x, h.y),
      w: c.width,
      h: c.height,
      t: 0,
      life,
      hp: h.face,
    });
    for (const f of w.foes) f.hits &= ~(16 << i);
  }
  if (h.t >= 34) h.act = ACT.free;
}

export function stepCar(w: World, z: Zone): void {
  const c = w.tune.car;
  z.x += z.hp * pps(c.speed);
  if (w.room.scene) wheels(w, z);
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

/** Up onto whatever comes, down from whatever ends. Over nothing at all it simply keeps going, because it is that kind of car. */
function wheels(w: World, z: Zone): void {
  const nose = standBelow(w, z.x + z.hp * 52, z.y - 74);
  const under = standBelow(w, z.x, z.y - 74);
  const ground = Math.min(nose, under);
  if (ground < z.y) z.y = Math.max(ground, z.y - 7);
  else if (ground - z.y < 200) z.y = Math.min(ground, z.y + 5);
}

const riders = (w: World, id: number): number => w.heroes.filter((h) => h.on && h.act === ACT.ride && h.ride === id).length;

/** In the car you may shoot, and nothing knocks you out of it. Jump gets you out early, otherwise he drops you off. */
export function stepRide(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (w.room.scene === RUSH) return swing(w, i);
  const car = w.zones.find((z) => z.id === h.ride);
  if (car?.kind === ZONE.plat) {
    steer(w, i, bits, car);
    if (bits & BTN.shoot && h.kind !== HERO.ink) shoot(w, i, bits & ~BTN.down);
    return;
  }
  // on a truck the way out is before the end of it, not after
  const deck = w.room.scene === 5 ? deckOf(w) : null;
  const [from, to] = deck ? [left(deck) + 60, right(deck) - 60] : [60, w.room.width - 60];
  const dir = car?.hp ?? h.face;
  let edge = !car || (car.x < from && dir < 0) || (car.x > to && dir > 0) || car.x < 60 || car.x > w.room.width - 60;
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
      vx: deck && edge ? -dir * 2 : dir * 2,
      vy: -Math.sqrt(2 * gravityOf(s) * 40),
    });
    w.emit('jump', h.x, h.y, i);
  } else if (bits & BTN.shoot && h.kind !== 2) shoot(w, i, bits & ~BTN.down);
}
