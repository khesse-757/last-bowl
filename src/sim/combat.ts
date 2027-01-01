import { answer, answers } from './answers';
import { FOE_SIZE, HERO_SIZE } from './body';
import { crowds, stops } from './breakout';
import { kickCan } from './enemies/can';
import { splitCheese } from './enemies/cheese';
import { cropSoak } from './enemies/crop';
import { washerSoak } from './enemies/washer';
import { cough, makeRoom } from './enemies/flies';
import { spill } from './enemies/raccoon';
import { lidStops } from './enemies/rat';
import { addSpecial } from './special';
import { campAt } from './zones';
import { sceneOf } from './scenes';
import { ACT, FOE, HERO, MODE, PICKUP, type Foe, type Hero } from './state';
import { pps, steps, type Tuning } from './tuning';
import type { World } from './world';

export interface Hit {
  damage: number;
  dir: number;
  push: number;
  lift: number;
  stunMs: number;
  who: number;
  from: 'melee' | 'shot' | 'gas' | 'support' | 'burn' | 'signature' | 'snap' | 'sky' | 'back' | 'blast' | 'beam' | 'punt';
  /** It came down on the head. */
  above?: boolean;
  freezeMs?: number;
  shake?: number;
}

export const FOE_KEYS = ['sock', 'sock', 'cologne', 'cheese', 'halfCheese', 'bug', 'raccoon', 'rat', 'duster', 'can', 'flies', 'washer', 'crop', 'hog', 'champ', 'porta', 'dog', 'coo', 'moon'] as const; // prettier-ignore
export const weightOf = (t: Tuning, f: Foe): number => (f.kind === FOE.dummy ? 3 : t[FOE_KEYS[f.kind] ?? 'sock'].weight);
const BOSSES: readonly number[] = [FOE.cheese, FOE.halfCheese, FOE.washer, FOE.crop, FOE.hog, FOE.champ, FOE.coo, FOE.moon];
export const isBoss = (f: Foe): boolean => BOSSES.includes(f.kind);
/** Beating him is worth something: enemies, bosses, and the few things that fight back. */
export const counts = (f: { kind: number }): boolean =>
  f.kind !== FOE.dummy &&
  (f.kind < FOE.lever ||
    f.kind === FOE.vent ||
    f.kind === FOE.scooter ||
    f.kind === FOE.string ||
    f.kind === FOE.gun ||
    f.kind === FOE.clamp ||
    f.kind === FOE.eye ||
    f.kind === FOE.belly);
export const alive = (f: Foe): boolean => f.mode !== MODE.dying;

/** One place where foes get hurt, so every hit freezes, shakes and throws by the same rules. */
export function hitFoe(w: World, f: Foe, hit: Hit): void {
  if (!alive(f)) return;
  // behind its shell a vent only makes a noise
  if (f.kind === FOE.vent && f.mode === MODE.warnSlam) return w.emit('blocked', f.x, f.y - 20);
  if (f.kind === FOE.can) return void kickCan(w, f, hit);
  if (f.kind === FOE.rat && lidStops(w, f, hit)) return;
  if (f.kind === FOE.flies && makeRoom(w, f, hit)) return;
  // a friend is a friend, and a closed door is a closed door
  if (f.kind === FOE.dog && f.tag) return;
  if (f.kind === FOE.porta && f.mode === MODE.calm) return w.emit('blocked', f.x, f.y - 24);
  // under his shell a bug only hears it
  if (f.kind === FOE.bug && f.tag > 0 && hit.from === 'shot' && !hit.above) return w.emit('lidclang', f.x, f.y - 12, hit.who, 1, -hit.dir);
  const hero = w.heroes[hit.who];
  const t = w.tune;
  let damage = hit.damage;
  if (f.mark > 0) damage *= t.whistle.times;
  if (f.mode === MODE.dazed) damage *= 1.5;
  const before = damage;
  damage *= sceneOf(w)?.soak?.(w, f, hit.from, hit.who) ?? 1;
  if (f.kind === FOE.crop) damage *= cropSoak(f, hit);
  damage *= washerSoak(w, f, hit);
  const share = before ? damage / before : 0;
  const big = answers(f);
  if (big) answer(w, f, hit, share);
  if (hero && campAt(w, hero)) damage *= t.camp.harder;
  // a robot leaves the levers and the last hit on anything big to people
  if ((w.run.robots >> hit.who) & 1 && hit.who >= 0) {
    damage *= t.scenes.robot;
    if (f.kind === FOE.lever) return;
    // cutting strings is fine: that only hurts the cheese, and the last bite is still yours
    if (
      isBoss(f) ||
      (f.kind >= FOE.lever && f.kind !== FOE.string && f.kind !== FOE.crate && f.kind !== FOE.scooter && f.kind !== FOE.blister)
    )
      damage = Math.min(damage, Math.max(0, f.hp - 1));
  }
  if (sceneOf(w)?.spared?.(w, f)) damage = Math.min(damage, Math.max(0, f.hp - 1));
  if (hit.from !== 'burn' && hit.from !== 'signature') addSpecial(w, hit.who, Math.min(damage, Math.max(0, f.hp)) * t.special.perDamage);
  // what it really cost him, for the results. Pots, lamps and the dummy do not count
  if (f.hp > 0 && counts(f)) w.emit('dealt', f.x, f.y, hit.who, Math.min(damage, f.hp));
  f.hp -= damage;
  // what does nothing does not light up either
  const dull = big && share <= 0;
  if (!dull) f.flash = hit.from === 'gas' || hit.from === 'burn' ? 1 : 3;
  const freeze = steps(hit.freezeMs ?? 0);
  f.freeze = Math.max(f.freeze, isBoss(f) ? stops(w, f, freeze) : freeze);
  if (isBoss(f)) crowds(w, f, hit);
  if (hero && (hit.from === 'melee' || (hit.from === 'sky' && !hero.grounded))) hero.freeze = Math.max(hero.freeze, freeze);
  if (hero && hit.from !== 'gas' && hit.from !== 'burn') {
    const { perHit, perBrick, perCard } = t.gas;
    const gain =
      hit.from === 'melee' || hit.from === 'sky' || hit.from === 'punt'
        ? perHit
        : hit.from === 'shot'
          ? hero.kind === HERO.jarl
            ? perBrick
            : perCard
          : 0;
    hero.gas = Math.min(100, hero.gas + gain);
    if (hero.chili) {
      f.burn = steps(t.toppings.burnMs);
      f.burnBy = hit.who;
    }
  }
  if (hit.shake) w.emit('shake', f.x, f.y, hit.who, hit.shake, hit.dir);
  const high = (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high;
  if (hit.from !== 'burn' && !dull)
    w.emit(hit.from === 'gas' ? 'gasbite' : 'hit', f.x - hit.dir * 4, f.y - high * 0.55, hit.who, damage, hit.dir);
  throwFoe(t, f, hit, w.crew);
  if (f.kind === FOE.flies && hit.from === 'gas') cough(w, f);
  // whoever only guesses leaves everything big standing until the host says it fell
  if (w.guess && (isBoss(f) || f.kind >= FOE.lever)) f.hp = Math.max(0.1, f.hp);
  if (f.hp <= 0) kill(w, f, hit);
}

function throwFoe(t: Tuning, f: Foe, hit: Hit, crew: number): void {
  const weight = weightOf(t, f);
  if (f.kind === FOE.dummy) {
    f.vx = 0;
    f.stun = 30;
    f.face = hit.dir;
    return;
  }
  // a lantern lets go of its chain
  if (f.kind === FOE.lantern) {
    f.rest = 1;
    f.hp = f.max;
    return;
  }
  // a lever stays where it is
  if (f.kind >= FOE.lever && f.kind !== FOE.pigeon) {
    f.face = hit.dir || f.face;
    return;
  }
  // bosses do not flinch, but they do rock a little when nothing else is going on
  if (isBoss(f)) {
    if (f.mode === MODE.calm || f.mode === MODE.dazed) f.vx += (hit.dir * pps(hit.push)) / weight / (crew * crew);
    return;
  }
  if (!hit.push && !hit.lift) return;
  f.cling = 0;
  f.vx = (hit.dir * pps(hit.push)) / weight;
  if (hit.lift) f.vy = -pps(hit.lift) / weight;
  f.stun = Math.max(f.stun, steps(hit.stunMs));
  f.mode = hit.lift > 100 ? MODE.thrown : MODE.stunned;
  f.bounces = hit.lift > 200 ? 1 : 0;
  f.grounded = hit.lift ? 0 : f.grounded;
}

function kill(w: World, f: Foe, hit: Hit): void {
  if (f.kind === FOE.dummy) {
    f.hp = f.max;
    return;
  }
  const hero = w.heroes[hit.who];
  if (hero) hero.gas = Math.min(100, hero.gas + w.tune.gas.perKill);
  w.run.kills++;
  w.emit('kill', f.x, f.y - 12, hit.who, f.kind, hit.dir);
  w.fog.punch(f.x, f.y - 14, isBoss(f) ? 110 : 62, 0.95);
  if (f.kind === FOE.raccoon) spill(w, f, f.tag);
  // Last Call lays its cakes out along the way. On the street everybody drops some
  else if (!w.room.scene && !w.room.practice && f.kind < FOE.lever) spill(w, f, isBoss(f) ? 4 : 1, 1);
  const hanging = f.kind === FOE.crop ? w.heroes[f.cling - 1] : undefined;
  if (hanging) Object.assign(hanging, { act: ACT.free, t: 0, vy: -4, grounded: 0, safe: 90 });
  const scene = sceneOf(w);
  if (!w.guess) scene?.killed?.(w, f, hit.who);
  if (f.kind === FOE.cheese && !scene) splitCheese(w, f);
  else if (!w.room.practice && f.kind < FOE.lever && w.rng.next() < w.tune.waves.foodChance * spiceOf(w).food) dropFood(w, f.x, f.y - 20);
  f.mode = MODE.dying;
  f.t = 0;
  f.cling = 0;
  f.vx = hit.dir * Math.max(Math.abs(f.vx), 1.6);
  f.vy = Math.min(f.vy, -2.4);
}

export function dropFood(w: World, x: number, y: number): void {
  w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: w.rng.int(0, 3), x, y, vx: 0, vy: -2.6, t: 0, life: 900 });
}

export const spiceOf = (w: World) =>
  w.room.scene && w.run.spice === 1 ? w.tune.journeySpicy : (w.tune.spice[w.run.spice] ?? w.tune.spice[1]!);

/** What a hit really takes: meaner with friends and with spice, and never more than nearly half of COACH. */
export function bite(w: World, h: Hero, damage: number): number {
  const { hurts, ease } = w.tune.storm;
  const own = w.room.out ? (hurts[h.kind] ?? 1) * (ease[Math.min(4, Math.floor(w.run.partT / 900))] ?? 1) : 1;
  const all = own * damage * (1 + (w.crew - 1) * w.tune.waves.hurtPerFriend) * spiceOf(w).hits * (h.godT ? w.tune.god.softer : 1);
  return Math.min(w.tune.hurt.most, all);
}

/** Knocks a hero about. `soft` damage nibbles without a stagger. `by` says what it was. Returns true if it landed. */
export function hurtHero(w: World, i: number, damage: number, dir: number, soft = false, by = 0): boolean {
  const h = w.heroes[i] as Hero;
  const t = w.tune.hurt;
  if (h.act === ACT.down || h.act === ACT.signature || h.act === ACT.getUp || w.safeMode || w.room.safe) return false;
  if (!soft && h.safe > 0) return false;
  if (!soft && (h.shieldT > 0 || h.eggReady)) {
    if (h.shieldT > 0) h.shieldT = 0;
    else {
      h.eggReady = 0;
      h.eggT = steps(w.tune.toppings.eggRestMs) / h.egg;
    }
    h.safe = steps(t.safeMs);
    w.emit('shield', h.x, h.y - 26, i);
    return false;
  }
  h.hp -= bite(w, h, damage);
  if (w.guess) h.hp = Math.max(0.1, h.hp);
  h.hitBy = by;
  addSpecial(w, i, damage * w.tune.special.perHurt);
  h.hurtT = soft ? 6 : 14;
  if (!soft) {
    h.safe = steps(t.safeMs);
    h.freeze = steps(t.freezeMs);
    // nothing stops JARL's big swing, and small hits stop none of them
    // helping hurts, but nothing stops it
    const busy = h.act === ACT.support || h.act === ACT.ride;
    const armored =
      busy || (h.kind === HERO.jarl && (h.godT > 0 || (h.act === ACT.melee && (h.combo >= 3 || damage <= w.tune.jarl.smallHit))));
    if (armored) h.freeze = 0;
    w.emit('hurt', h.x, h.y - (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).high / 2, i, damage, dir);
    w.emit('shake', h.x, h.y, i, t.shake, dir);
    if (!armored && h.hp > 0) {
      h.act = ACT.hurt;
      h.t = h.combo = h.comboT = 0;
      h.vx = dir * pps(t.push);
      h.vy = -pps(t.lift);
      h.grounded = h.canCut = 0;
    }
  }
  if (h.hp <= 0) goDown(w, i, dir);
  return true;
}

function goDown(w: World, i: number, dir: number): void {
  const h = w.heroes[i] as Hero;
  h.hp = h.t = h.revive = h.combo = h.shootT = 0;
  h.act = ACT.down;
  h.vx = dir * 1.4;
  h.vy = -2.2;
  h.grounded = 0;
  for (const f of w.foes) {
    if (f.cling !== i + 1) continue;
    f.cling = 0;
    f.mode = MODE.calm;
    f.rest = 40;
  }
  w.run.last = h.hitBy;
  w.emit('down', h.x, h.y - 20, i, h.hitBy);
}
