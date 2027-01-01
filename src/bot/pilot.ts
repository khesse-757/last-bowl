import { BTN } from '../sim/input';
import type { Goal } from '../sim/scenes/kit';
import { ACT, HERO, type Hero } from '../sim/state';

/** What the pilot wants from the thumbs. `presses` is how many times to press Jump, `hold` keeps the last one down. */
export interface Steer {
  bits: number;
  presses: 0 | 1 | 2 | 3;
  hold: boolean;
}

/** Gets a robot to a place in a scene, over whatever is in the way. */
export class Pilot {
  private stuck = 0;
  private lastX = 0;

  steer(me: Hero, goal: Goal, tick: number): Steer {
    const way = this.way(me, goal, tick);
    if (goal.punt === undefined || !me.ammo) return way;
    // SPIDER keeps it glowing on his knee until he stands right, and then he lets go
    const off = (goal.punt - me.x) * me.face;
    const right = me.grounded && off > 40 && off < 190 && me.charge >= 49;
    const turn = me.grounded && Math.abs(goal.x - me.x) < 60 && off < 0 ? (me.face > 0 ? BTN.left : BTN.right) : 0;
    return { ...way, bits: (turn || way.bits & ~BTN.smash) | (right ? 0 : BTN.shoot) };
  }

  private way(me: Hero, goal: Goal, tick: number): Steer {
    const dx = goal.x - me.x;
    const high = me.y - goal.y;
    const near = goal.hit ? 20 : 7;
    let bits = Math.abs(dx) < near ? 0 : dx > 0 ? BTN.right : BTN.left;
    let presses: Steer['presses'] = 0;
    this.stuck = bits && Math.abs(me.x - this.lastX) < 0.3 ? this.stuck + 1 : 0;
    this.lastX = me.x;
    if (me.act === ACT.ledge) return { bits: 0, presses: tick % 12 === 0 ? 1 : 0, hold: false };
    if (goal.duck && me.grounded) return { bits: BTN.down, presses: 0, hold: false };
    if (high > 14 && Math.abs(dx) < 96) {
      // from the ground, or from the top of the last jump
      if (me.grounded || me.vy > -0.6) presses = high > 60 || Math.abs(dx) > 60 ? 2 : 1;
      if (!me.grounded && high > 24 && me.gas > 22) presses = 3;
    } else if (high < -20 && me.grounded && Math.abs(dx) < 30) bits = BTN.down;
    else if (this.stuck > 14) presses = 2;
    // close enough, and in the air: one more press is the fart
    if (goal.fart && !me.grounded && Math.abs(dx) < 34 && Math.abs(high) < 34 && tick % 10 === 0) presses = 1;
    // on his cards the stick lifts COACH
    if (me.fly && high > 6) bits |= BTN.up;
    // steering straight up under a ledge only finds its bottom
    if (goal.hit && !(bits & BTN.down) && Math.abs(dx) < 46 && Math.abs(high) < 44) {
      if (dx * me.face < 0) bits |= dx > 0 ? BTN.right : BTN.left;
      if (tick % 9 < 2) bits |= BTN.smash;
    } else if (goal.hit && Math.abs(dx) < 200 && Math.abs(high) < 30 && me.kind !== HERO.jarl && tick % 24 < 14) bits |= BTN.shoot;
    return { bits, presses, hold: me.kind === HERO.coach && high > 30 };
  }
}
