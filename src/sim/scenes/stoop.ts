import { offerToppings } from '../pickups';
import { FLOOR } from '../rooms';
import { ACT, PICKUP, type Hero } from '../state';
import { arc, finish, lead, say, cakes, up, type Scene } from './kit';

export const CART = 205;
export const STEPS = 490;
/** The door that is open already. */
export const OUT = 740;
/** The bowls hang here for a long time. Nobody is in a hurry. */
const PATIENT = 60 * 600;

export const sitting = (h: Hero): boolean => h.crouch > 0 && Math.abs(h.x - STEPS) < 70;

/** Everybody breathe. A cart, a topping, a step to sit on, and one thing to say. */
export const stoop: Scene = {
  start(w) {
    w.heroes.forEach((h, i) => h.on && w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: i % 4, x: CART - 34 + i * 24, y: FLOOR - 30, vx: 0, vy: 0, t: 0, life: PATIENT })); // prettier-ignore
    offerToppings(w, 340, FLOOR - 74, PATIENT);
    cakes(w, arc(590, 190, 6, 20, 30));
  },
  step(w) {
    const { run } = w;
    if (run.t === 100) say(w, 18);
    // a line each time somebody sits down for a while, and never more than there is to say
    run.a = up(w).some(sitting) ? run.a + 1 : 0;
    if (run.a === 50 && run.b < 4) {
      run.a = -170;
      say(w, (w.crew > 1 ? 19 : 23) + run.b++);
    }
    // you can go without a topping, but somebody will say something
    const leaving = lead(w) > 715;
    if (leaving && !run.picked && run.c++ === 0) say(w, 34);
    if (leaving && (run.picked || run.c > 200)) finish(w);
  },
  guide(w, i) {
    const h = w.heroes[i] as Hero;
    const bowls = w.pickups.filter((p) => p.kind === PICKUP.topping);
    if (!(w.run.picked & (1 << i)) && bowls.length) {
      const bowl = bowls[i % bowls.length]!;
      return { x: bowl.x, y: bowl.y + 26, hurry: true };
    }
    const seat = { x: STEPS - 42 + i * 28, y: FLOOR };
    // a robot stays on the step until a person gets up and goes
    const people = w.heroes.filter((o, n) => o.on && o !== h && !((w.run.robots >> n) & 1) && o.act !== ACT.down);
    const leave = (w.run.robots >> i) & 1 ? people.some((o) => o.x > 640) : w.run.b > 3 || w.run.t > 60 * 24;
    if (leave) return { x: OUT, y: FLOOR, hurry: true };
    return Math.abs(h.x - seat.x) < 12 ? { ...seat, duck: true } : seat;
  },
};
