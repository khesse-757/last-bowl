import { isFriend } from '../sim/scenes/kit';
import { isRobot } from '../sim/bowls';
import { atLastBowl, STEP, topOf } from '../sim/scenes/finale';
import { lastCall } from '../sim/scenes/blue/last';
import { mayLand } from '../sim/scenes/blue/now';
import { BTN } from '../sim/input';
import { Rng } from '../sim/rng';
import { ACT, FOE, HERO, MISSILE, MODE, PHASE, PICKUP, ZONE, type Hero } from '../sim/state';
import { goalFor } from '../sim/scenes';
import type { Goal } from '../sim/scenes/kit';
import type { World } from '../sim/world';
import { airHands } from './air';
import { Pilot } from './pilot';

/** What a player sees, a third of a second late. */
interface Glimpse {
  foes: { kind: number; mode: number; x: number; y: number; vx: number; vy: number; riding: boolean }[];
  scents: number[];
  missiles: { kind: number; x: number; y: number; vx: number }[];
  foam: { x: number; w: number }[];
}

/** Steps between something happening and the robot knowing. */
const REACTION = 18;

const rolls = (kind: number): boolean => kind === FOE.cheese || kind === FOE.halfCheese;
const big = (kind: number): boolean =>
  rolls(kind) ||
  kind === FOE.washer ||
  kind === FOE.crop ||
  kind === FOE.hog ||
  kind === FOE.champ ||
  kind === FOE.coo ||
  kind === FOE.moon;

/** A finger that taps, by something that changes every step. */
const w20 = (seen: Glimpse): boolean => Math.round((seen.missiles[0]?.x ?? seen.foes[0]?.x ?? 0) * 0.35) % 2 === 0;

/** How far from a foe each hero likes to stand, and how close he has to be to use his hands or feet. */
const LIKES = [34, 100, 84, 130] as const;
const REACH = [48, 38, 38, 26] as const;

/**
 * Plays about as well as a friend on the couch: 300 ms late, a bit sloppy with distance, and prone to button mashing.
 * It only presses buttons, so it can sit in any seat.
 */
export class Bot {
  private readonly rng: Rng;
  private readonly memory: Glimpse[] = [];
  /** Jump presses still to come, how long this one is held, and the pause before the next. */
  private presses = 0;
  private holdFor = 0;
  private pause = 0;
  private long = false;
  private tapped = false;
  private sloppy = 0;
  private lazy = 0;
  /** The height he last stood on. */
  private stood = 0;
  private wish: number;
  private readonly pilot = new Pilot();

  constructor(
    readonly seat: number,
    seed: number,
  ) {
    this.rng = new Rng(seed * 7919 + seat);
    this.wish = this.rng.int(0, 2);
  }

  think(w: World): number {
    const me = w.heroes[this.seat];
    this.memory.push({
      foes: w.foes
        .filter((f) => f.kind !== FOE.dummy && !isFriend(f) && f.mode !== MODE.dying && f.kind < FOE.lever)
        .map((f) => ({ kind: f.kind, mode: f.mode, x: f.x, y: f.y, vx: f.vx, vy: f.vy, riding: f.cling === this.seat + 1 })),
      scents: w.zones.filter((z) => z.kind === ZONE.scent).map((z) => z.x),
      missiles: w.missiles.filter((m) => !m.back).map((m) => ({ kind: m.kind, x: m.x, y: m.y, vx: m.vx })),
      foam: w.zones.filter((z) => z.kind === ZONE.foam).map((z) => ({ x: z.x, w: z.w })),
    });
    if (this.memory.length > REACTION + 1) this.memory.shift();
    const seen = this.memory[0];
    if (!me || !seen || me.act === ACT.down) return 0;
    if (w.room.onlyGas) return airHands(w, me, this.seat);
    // nobody hangs around on a ledge
    if (me.act === ACT.ledge && me.t > 50) return w.run.tick % 12 < 3 ? BTN.jump : 0;
    if (w.run.tick % 40 === 0) {
      this.sloppy = (this.rng.next() - 0.5) * 26;
      this.lazy = this.rng.next();
    }
    // the last one belongs to the people. Only a crew of robots does it by itself
    if (atLastBowl(w)) return lastCall(w) && !w.heroes.some((h, i) => h.on && !isRobot(w, i)) && w.run.tick % 8 < 4 ? BTN.special : 0;
    let bits = this.aim(w, me, seen);
    bits |= this.legs();
    // he stays up by himself now, so whoever wants to come down has to say so
    if (me.fly && !this.holdFor && !this.presses && !(bits & (BTN.up | BTN.shoot))) bits |= BTN.down;
    if (w.room.scene && !(bits & BTN.down) && me.grounded) {
      const aside = this.makeRoom(w, me);
      if (aside) bits = (bits & ~(BTN.left | BTN.right)) | aside;
    }
    return w.room.scene === 3 && w.run.part === 3 && w.run.c < 2 ? this.edge(me, bits) : bits;
  }

  /** Nobody walks off a roof to chase a helicopter. */
  private edge(me: Hero, bits: number): number {
    const back = me.x < 84 ? BTN.right : me.x > 406 ? BTN.left : 0;
    return back ? (bits & ~(BTN.left | BTN.right)) | back : bits;
  }

  /** Two heroes on one spot are one blob. Whoever sits further down the row takes a step aside. */
  private makeRoom(w: World, me: Hero): number {
    const o = w.heroes.find((h, i) => i < this.seat && h.on && Math.abs(h.x - me.x) < 26 && Math.abs(h.y - me.y) < 20);
    return !o || w.run.tick % 40 > 24 ? 0 : o.x > me.x || (o.x === me.x && this.seat % 2) ? BTN.left : BTN.right;
  }

  /** Holds and lets go of jump like a thumb would. */
  private legs(): number {
    if (this.holdFor > 0) {
      if (--this.holdFor === 0) this.pause = 8;
      return BTN.jump;
    }
    if (this.pause > 0) this.pause--;
    else if (this.presses > 0) {
      this.presses--;
      this.holdFor = this.long ? 40 : 7;
    }
    return 0;
  }

  /** One press jumps, two add the free move, three add the gas boost. */
  private jump(presses: 1 | 2 | 3, long = false): void {
    if (this.holdFor || this.pause || this.presses) return;
    this.long = long;
    this.holdFor = presses === 1 && long ? 40 : 12;
    this.presses = presses - 1;
  }

  private aim(w: World, me: Hero, seen: Glimpse): number {
    const go = (x: number, near: number) => (Math.abs(x - me.x) < near ? 0 : x > me.x ? BTN.right : BTN.left);
    const friend = w.heroes.find((h) => h.on && h.act === ACT.down);
    const foe = seen.foes.reduce<Glimpse['foes'][number] | undefined>(
      (best, f) => (!best || Math.abs(f.x - me.x) < Math.abs(best.x - me.x) ? f : best),
      undefined,
    );
    if (w.room.scene === 8 && w.run.part === STEP.stand) {
      if (me.special >= 100 && mayLand(w, this.seat)) return BTN.special;
    } else if (me.special >= 100 && w.run.tick % 8 < 4 && this.showtime(w, me, seen)) return BTN.special;
    this.dodge(me, seen);
    const quick = this.duckAndBat(me, seen);
    if (quick) return quick;
    const plan = w.room.scene ? this.follow(w, me, foe, seen) : null;
    if (plan !== null) return plan;
    // never leave a friend emoting alone
    const party = w.heroes.find((h) => h !== me && h.on && h.act === ACT.emote);
    if (party && !foe) return go(party.x, 40) || (w.run.tick % 20 === 0 ? BTN.emote : 0);
    if (me.act === ACT.emote || me.act === ACT.feast) return 0;
    // duck under perfume, and lay a wall when there is time for it
    if (me.grounded && seen.scents.some((x) => Math.abs(x - me.x) < 34) && this.lazy <= 0.4) return BTN.down;
    if (me.kind === HERO.jarl && me.grounded && !me.passiveT && this.lazy < 0.5 && foe && Math.abs(foe.x - me.x) > 130) return BTN.down;
    if (friend && (!foe || Math.abs(foe.x - me.x) > 34 || this.lazy > 0.4)) {
      const bits = go(friend.x, 10);
      return bits || (foe && Math.abs(foe.x - me.x) < 60 ? this.punch(me, foe) : 0);
    }
    if (w.run.phase === PHASE.pick && !(w.run.picked & (1 << this.seat))) {
      const bowls = w.pickups.filter((p) => p.kind === PICKUP.topping);
      const bowl = bowls[this.wish % Math.max(1, bowls.length)];
      if (bowl && Math.abs(bowl.x - me.x) < 14 && me.grounded) {
        this.jump(1);
        this.wish = this.rng.int(0, 2);
      }
      return bowl ? go(bowl.x, 8) : 0;
    }
    const food = w.pickups.find((p) => p.kind === PICKUP.food);
    if (food && (!foe || me.hp < 70) && Math.abs(food.x - me.x) < 200) return go(food.x, 5) | (foe ? this.punch(me, foe) : 0);
    if (!foe) return go(w.room.width / 2 + this.sloppy * 3, 60);
    return this.fight(w, me, seen, foe, go);
  }

  /** In a scene there is somewhere to be. Fights what is in the way, then goes on. Null means fight as usual. */
  private follow(w: World, me: Hero, foe: Glimpse['foes'][number] | undefined, seen: Glimpse): number | null {
    if (me.grounded) this.stood = me.y;
    const goal = goalFor(w, this.seat, this.stood);
    const friend = w.heroes.find((h) => h !== me && h.on && h.act === ACT.down);
    if (friend && !topOf(w)) {
      if (Math.abs(friend.y - me.y) < 30 && Math.abs(friend.x - me.x) < 260) return null;
      // no bowls left: whoever is standing comes, from wherever he is
      if (!w.run.bowls) return this.walk(w, me, { x: friend.x, y: friend.y, hurry: true });
    }
    // hurt, with a bowl close by: eat first, and do not change your mind halfway
    const food = topOf(w)
      ? undefined
      : w.pickups.find((p) => p.kind === PICKUP.food && Math.abs(p.x - me.x) < 160 && Math.abs(p.y - me.y) < 40);
    if (food && me.hp < 70) return this.walk(w, me, { x: food.x, y: food.y });
    if (!goal) return foe ? null : 0;
    const close = foe && Math.abs(foe.x - me.x) < (goal.hurry ? 46 : 170) && Math.abs(foe.y - me.y) < 40;
    const danger = close && !goal.duck && goal.punt === undefined;
    if (danger && !goal.hurry) return null;
    const bits = this.walk(w, me, goal);
    // COACH's dive goes all the way down, and down there is the Stink
    if (topOf(w) && me.kind === HERO.coach && !me.grounded) return bits | (danger ? BTN.shoot : 0);
    if (me.fly && this.holdFor && me.y > goal.y - 6) this.holdFor = Math.max(this.holdFor, 6);
    // on the run he still swings at whatever stands in front of him
    return bits | (danger && foe && seen.foes.length ? this.punch(me, foe) : 0);
  }

  private walk(w: World, me: Hero, goal: Goal): number {
    const { bits, presses, hold } = this.pilot.steer(me, goal, w.run.tick);
    if (presses) this.jump(presses, hold);
    return bits;
  }

  /** Joins a friend's signature at once. Starts one for a boss or a crowd, and waits a little for a friend who is nearly there. */
  private showtime(w: World, me: Hero, seen: Glimpse): boolean {
    // a big one is worth walking up to first
    const ahead = seen.foes.filter((f) => Math.abs(f.x - me.x) < (w.room.scene && big(f.kind) ? 130 : 280));
    if (!ahead.length || me.act === ACT.signature) return false;
    if (w.room.scene && !ahead.some((f) => (f.x - me.x) * me.face > 0)) return false;
    if (w.run.linkT > 0 && w.run.linkT < 105) return true;
    const boss = ahead.some((f) => big(f.kind));
    if (!boss && ahead.length < 4) return false;
    const nearly = w.heroes.some((h) => h !== me && h.on && h.act !== ACT.down && h.special > 78 && h.special < 100);
    return !nearly || w.run.tick % 900 < 12;
  }

  private fight(w: World, me: Hero, seen: Glimpse, foe: Glimpse['foes'][number], go: (x: number, near: number) => number): number {
    const boss = big(foe.kind);
    const gap = Math.abs(foe.x - me.x);
    const crowd = seen.foes.filter((f) => Math.abs(f.x - me.x) < 95).length;
    const riders = seen.foes.some((f) => f.riding);
    if (riders && this.lazy > 0.5 && me.gas > 22) this.jump(3);
    if (me.kind === HERO.coach && !me.fly && this.lazy > 0.55 && gap < 170) this.jump(1, true);
    if (me.fly && this.holdFor && me.fuel > 12) this.holdFor = 9;
    if (me.gas >= 50 && (crowd >= 3 || (boss && gap < 90 && this.lazy > 0.6)) && w.run.tick % 20 === 0) return BTN.support;
    // JARL wants to be close. COACH keeps his distance unless they come to him.
    const blocked = seen.scents.some((x) => (x - me.x) * (x - foe.x) < 0);
    // a lid that will not open from here gets a visit
    const visit = me.kind === HERO.spider && foe.kind === FOE.rat && w.run.tick % 900 < 240;
    const like = blocked || visit || foe.kind === FOE.flies ? 34 : (LIKES[me.kind] ?? 120);
    const open = foe.mode === MODE.dazed;
    const wanted = open ? 30 : boss ? Math.max(like, 80) : like;
    // he is standing on something above it: down there is where the fight is
    if (w.room.platforms.length && me.grounded && foe.y - me.y > 24 && gap < 150)
      return this.walk(w, me, { x: foe.x + (me.x < foe.x ? -like : like) * 0.7, y: foe.y });
    // it is standing on something above him
    const over = w.room.platforms.length > 0 && gap < 70 && me.y - foe.y > 24;
    if (over && me.grounded) this.jump(2);
    let bits = 0;
    if (gap > wanted + 16 + this.sloppy) bits |= go(foe.x, 0);
    else if (gap < wanted - 46 && foe.mode !== MODE.dazed && me.kind !== HERO.jarl && this.lazy > 0.3)
      bits |= foe.x > me.x ? BTN.left : BTN.right;
    else if ((foe.x - me.x) * me.face < 0) bits |= go(foe.x, 0);
    return gap < 230 ? bits | this.punch(me, foe) : bits;
  }

  /** Smash up close, Shoot from afar. Taps and holds in turns. */
  private punch(me: Hero, foe: Glimpse['foes'][number]): number {
    this.tapped = !this.tapped;
    if (this.lazy >= 0.75 && !this.tapped) return 0;
    const reach = (REACH[me.kind] ?? 26) + (big(foe.kind) ? 16 : 6);
    const gap = Math.abs(foe.x - me.x);
    // shots go right through a cloud of flies
    if (foe.kind === FOE.flies && (me.kind === HERO.spider || me.kind === HERO.coach)) return gap < 60 ? BTN.smash : 0;
    const near = gap < reach + this.sloppy * 0.3;
    // INK holds a shot until it glows, and dances when they get close
    if (me.kind === HERO.ink && !near) return me.charge < 52 ? BTN.shoot : 0;
    // JARL opens with both barrels, then the hammer loads them again
    if (me.kind === HERO.jarl) return gap < 62 && me.ammo && this.lazy < 0.45 ? BTN.shoot : near || gap < 60 ? BTN.smash : 0;
    // COACH from the air: dive now and then, cards the rest of the time
    if (me.kind === HERO.coach && me.fly) return gap < 90 && gap > 24 && this.lazy > 0.75 ? BTN.smash : BTN.shoot;
    // SPIDER lets the ball glow for whoever is big or hides behind a lid, and now and then for the fun of it
    if (me.kind === HERO.spider) {
      const worth = big(foe.kind) || foe.kind === FOE.rat || this.lazy < 0.3;
      if (me.ammo && (me.charge > 6 || (worth && (!near || (foe.mode === MODE.dazed && this.lazy < 0.8)))))
        return me.charge < 49 ? BTN.shoot : 0;
      // otherwise he presses again when it is back
      return near ? BTN.smash : me.ammo && this.tapped ? BTN.shoot : 0;
    }
    if (near) return BTN.smash;
    return BTN.shoot;
  }

  /** What is in the air, a third of a second ago: hit it back, get under it, or get out from under it. */
  private duckAndBat(me: Hero, seen: Glimpse): number {
    if (me.act !== ACT.free && me.act !== ACT.melee) return 0;
    const away = (x: number) => (x > me.x ? BTN.left : BTN.right);
    for (const m of seen.missiles) {
      const dx = m.x - me.x;
      const flat = m.kind === MISSILE.pellet || m.kind === MISSILE.plate;
      if (!flat) {
        // it is coming down on him
        if (Math.abs(dx + m.vx * 24) < 24 && m.y < me.y - 12 && this.lazy < 0.8) return away(m.x + m.vx * 30);
        continue;
      }
      if (m.vx * dx > 0 || Math.abs(dx) > 120 || Math.abs(m.y - (me.y - 24)) > 34) continue;
      if (m.kind === MISSILE.plate && this.lazy < 0.55) {
        const face = dx > 0 ? BTN.right : BTN.left;
        return Math.abs(dx) < 104 ? (me.face === Math.sign(dx) ? (w20(seen) ? BTN.smash : 0) : face) : 0;
      }
      if (this.lazy > 0.86) continue;
      if (m.y < me.y - 26) return me.grounded ? BTN.down : 0;
      this.jump(1);
    }
    for (const z of seen.foam) if (Math.abs(z.x - me.x) < z.w / 2 + 46) this.jump(2);
    for (const f of seen.foes) {
      const gap = Math.abs(f.x - me.x);
      if (f.kind === FOE.crop && f.mode === MODE.warnSlam && gap < 60 && this.lazy < 0.8) return away(f.x);
      if (f.kind === FOE.washer && f.mode === MODE.warn && gap < 100 && this.lazy < 0.7) return away(f.x);
      if (f.kind === FOE.can && f.mode === MODE.act && gap < 90 && this.lazy < 0.7)
        return (f.x - me.x) * me.face > 0 ? (w20(seen) ? BTN.smash : 0) : f.x > me.x ? BTN.right : BTN.left;
    }
    return 0;
  }

  /** Jumps over what it noticed in time, and sometimes too late. */
  private dodge(me: Hero, seen: Glimpse): void {
    for (const f of seen.foes) {
      const dx = f.x - me.x;
      const coming = f.vx * dx < 0;
      if (rolls(f.kind) && f.mode === MODE.act && coming && Math.abs(dx) < 135 + this.sloppy) this.jump(2);
      if (rolls(f.kind) && f.mode === MODE.slam && Math.abs(dx) < 90 && f.vy > 2) this.jump(1);
      if (f.kind === FOE.sock && f.mode === MODE.act && coming && Math.abs(dx) < 60 && this.lazy > 0.7) this.jump(1);
    }
    if (seen.scents.some((x) => Math.abs(x - me.x) < 34) && this.lazy > 0.4) this.jump(me.gas > 40 ? 3 : 2);
  }
}
