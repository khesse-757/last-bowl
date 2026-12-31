import { HERO_SIZE, groundBelow } from './body';
import { addCakes } from './bowls';
import { helped } from './special';
import { statsOf } from './stats';
import { ACT, HERO, PICKUP, TOPPING, type Pickup } from './state';
import type { World } from './world';

/** The bowl each hero loves, by hero kind. It is also the food number. */
export const FAVORITE = [3, 0, 1, 2] as const;
/** SPIDER's thermos, as a food number. */
export const CHAI = 4;

export function stepPickups(w: World): void {
  w.pickups = w.pickups.filter((p) => {
    p.t++;
    if (p.kind === PICKUP.food) {
      p.vy = Math.min(4, p.vy + 0.18);
      const ground = groundBelow(w, p.x, p.y);
      p.y = Math.min(ground, p.y + p.vy);
      p.x += p.vx;
      p.vx *= p.y >= ground ? 0.7 : 0.99;
    }
    if (p.t > p.life) return false;
    // a thermos has to leave his hand first
    if (p.sub === CHAI && p.kind === PICKUP.food && p.t < 26) return true;
    return !w.heroes.some((h, i) => {
      if (!h.on || h.act === ACT.down) return false;
      const { half, high } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
      if (Math.abs(h.x - p.x) > half + 11 || p.y < h.y - high - 8 || p.y - 14 > h.y) return false;
      if (p.kind === PICKUP.cake) return take(w, i, p);
      return p.kind === PICKUP.food ? eat(w, i, p) : top(w, i, p);
    });
  });
}

/** Fish cakes are for people. A robot leaves them hanging. */
function take(w: World, i: number, p: Pickup): boolean {
  if ((w.run.robots >> i) & 1) return false;
  w.emit('cake', p.x, p.y, i);
  addCakes(w, i, 1 + p.sub);
  return true;
}

function eat(w: World, i: number, p: Pickup): boolean {
  const h = w.heroes[i];
  if (!h) return false;
  const full = statsOf(w.tune, h.kind).health;
  // food is health and nothing else, so whoever is full leaves it for later
  if (h.hp >= full - 1) {
    if (p.t % 70 === 30) w.emit('full', p.x, p.y - 10, i);
    return false;
  }
  const twice = FAVORITE[h.kind] === p.sub ? 2 : 1;
  if (p.sub === CHAI) w.heroes.forEach((o, n) => o.on && o.kind === HERO.spider && helped(w, n, i, 'chai'));
  const heals = p.sub === CHAI ? w.tune.chai.heals : w.tune.waves.foodHeals * twice;
  h.hp = Math.min(full, h.hp + heals);
  h.gas = Math.min(100, h.gas + 12);
  w.emit('food', p.x, p.y - 10, i, twice);
  return true;
}

function top(w: World, i: number, p: Pickup): boolean {
  const h = w.heroes[i];
  const bit = 1 << i;
  // in the waves room everyone gets one, and the bowl stays for the others
  if (!h || w.run.picked & bit || p.t < 20) return false;
  if (!w.room.practice) w.run.picked |= bit;
  if (p.sub === TOPPING.chili) h.chili++;
  else if (p.sub === TOPPING.garlic) h.garlic++;
  else {
    h.egg++;
    h.eggReady = 1;
  }
  w.emit('topping', p.x, p.y, i, p.sub);
  if (w.room.practice) {
    p.t = -400;
    p.y = -100;
    return false;
  }
  return w.crew === 1;
}

/** Three floating bowls around the crew. Jump into the one you want. */
export function offerToppings(w: World, middle: number, y: number, life: number): void {
  const x = Math.max(130, Math.min(w.room.width - 130, middle));
  [TOPPING.chili, TOPPING.egg, TOPPING.garlic].forEach((sub, n) => {
    w.pickups.push({ id: w.id(), kind: PICKUP.topping, sub, x: x + (n - 1) * 88, y, vx: 0, vy: 0, t: 0, life });
  });
}
