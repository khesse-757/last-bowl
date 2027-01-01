import { topOf } from './scenes/finale';
import { dashing, refreshAir, stepDash } from './air';
import { stepAttack, tryAttack } from './attack';
import { HERO_SIZE, moveBody, roomBelow, toward } from './body';
import { standTall, stepCrouch } from './crouch';
import { stepEmote, tryEmote } from './emotes';
import { fogThickness } from './gasRules';
import { BTN, dirX, dirY } from './input';
import { leash } from './leash';
import { gravityOf, tryJump } from './jump';
import { stepLedge, tryGrab } from './ledge';
import { friendDown, stepPassive } from './passives';
import { statsOf } from './stats';
import { stepSignature, trySignature } from './signatures';
import { isFull } from './special';
import { stepRide } from './spider';
import { stepSupport, trySupport } from './supports';
import { stepHeat } from './ball';
import { stepFly, tapDown } from './flight';
import { juggles } from './punt';
import { stepReload } from './shotgun';
import { stepGod } from './thunder';
import { ACT, FREE, HERO, ZONE, type Hero } from './state';
import { pps, steps, type HeroStats, type Tuning } from './tuning';
import type { World } from './world';

export function newHero(kind: number, tune: Tuning): Hero {
  const s = statsOf(tune, kind);
  return {
    on: kind >= 0 ? 1 : 0, kind: Math.max(0, kind), act: ACT.free, t: 0, x: 0, y: 0, vx: 0, vy: 0, face: 1, grounded: 1, drop: 0,
    hp: s.health, gas: tune.gas.start, held: 0, ledge: 0, jumpBuf: 0, smashBuf: 0, shootBuf: 0, freshT: 255, runT: 0, supportBuf: 0, special: 0, specialBuf: 0, canCut: 0, freeze: 0, safe: 0,
    combo: 0, comboT: 0, shootT: 0, charge: 0, beat: 0, ride: 0, aimX: 1, aimY: 0, boostT: 255, landT: 255, coughT: 0, crouch: 0, riseT: 255,
    airUsed: 0, airT: 255, airMove: 0, dashX: 0, dashY: 0, grabT: 0, ledgeY: 0, turnT: 255, stopT: 255, passiveT: 0, shieldT: 0,
    revive: 0, helped: 0, homeX: 0, homeY: 0, hitBy: 0, chili: 0, egg: 0, eggReady: 0, eggT: 0, garlic: 0, hurtT: 0,
    ammo: kind === HERO.jarl ? tune.bricks.shells : kind === HERO.spider ? 1 : 0, reloadT: 0, heat: 0, fly: 0, fuel: steps(tune.fly.lastMs), dives: 0, jumpT: 0, tapT: 0, godT: 0,
  }; // prettier-ignore
}

const less = (v: number): number => (v > 0 ? v - 1 : 0);

export function stepHero(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const s = statsOf(w.tune, h.kind);
  const pressed = bits & ~h.held;
  h.held = bits;
  const buffer = steps(w.tune.control.bufferMs) + 1;
  const frozen = h.freeze > 0;
  // a press during a hit freeze waits for the freeze to end
  // Jump and Support pressed in the middle of a swing wait for the hit to land
  const busy = frozen || h.act === ACT.melee;
  h.jumpBuf = pressed & BTN.jump ? buffer : busy ? h.jumpBuf : less(h.jumpBuf);
  h.smashBuf = pressed & BTN.smash ? buffer : frozen ? h.smashBuf : less(h.smashBuf);
  h.shootBuf = pressed & BTN.shoot ? buffer : frozen ? h.shootBuf : less(h.shootBuf);
  h.freshT = pressed & BTN.shoot ? 0 : Math.min(255, h.freshT + 1);
  h.supportBuf = pressed & BTN.support ? buffer : busy ? h.supportBuf : less(h.supportBuf);
  // Special waits longer: it works as soon as he is back on his feet. Pressed too early it is forgotten
  h.specialBuf = pressed & BTN.special && isFull(h) ? buffer * 3 : busy ? h.specialBuf : less(h.specialBuf);
  h.jumpT = pressed & BTN.jump || !(bits & BTN.jump) ? 0 : Math.min(255, h.jumpT + 1);
  h.hurtT = less(h.hurtT);
  if (h.kind === HERO.coach) tapDown(h, pressed);
  if (frozen) {
    h.freeze--;
    return;
  }
  h.t = Math.min(60000, h.t + 1);
  for (const k of ['safe', 'comboT', 'shootT', 'coughT', 'shieldT', 'drop', 'grabT'] as const) h[k] = less(h[k]);
  for (const k of ['boostT', 'landT', 'riseT', 'airT', 'turnT', 'stopT'] as const) h[k] = Math.min(255, h[k] + 1);
  if (h.egg && !h.eggReady && --h.eggT <= 0) h.eggReady = 1;
  refill(w, h);
  if (h.kind === HERO.jarl) stepReload(w, i, h);
  else if (h.kind === HERO.spider) stepHeat(w, i, h);
  stepGod(w, i, h);
  if (trySignature(w, i)) h.jumpBuf = h.smashBuf = h.shootBuf = h.supportBuf = 0;
  else if ((h.act === ACT.emote || h.act === ACT.feast) && stepEmote(w, i, bits)) h.jumpBuf = h.smashBuf = h.shootBuf = h.supportBuf = 0;
  else act(w, i, h, s, bits, pressed);
  if (h.act !== ACT.free && h.act !== ACT.melee) {
    standTall(h);
    h.charge = 0;
  }
  if (h.act !== ACT.ledge && h.act !== ACT.ride) fall(w, i, h, s, bits);
  tryGrab(w, i, bits);
  stepPassive(w, i);
}

function act(w: World, i: number, h: Hero, s: HeroStats, bits: number, pressed: number): void {
  switch (h.act) {
    case ACT.free:
      if (tryEmote(w, i, pressed, bits)) break;
      if (!trySupport(w, i) && !tryAttack(w, i, bits)) tryJump(w, i, bits);
      if (h.act === ACT.free && !stepCrouch(w, i, bits)) walk(w, i, h, s, bits, 1);
      break;
    case ACT.melee:
      stepAttack(w, i, bits);
      break;
    case ACT.signature:
      stepSignature(w, i);
      break;
    case ACT.support:
      stepSupport(w, i);
      h.vx = toward(h.vx, 0, 0.2);
      break;
    case ACT.hurt:
      h.vx = toward(h.vx, 0, 0.06);
      if (h.t >= steps(w.tune.hurt.stunMs)) h.act = ACT.free;
      break;
    case ACT.ride:
      stepRide(w, i, bits);
      break;
    case ACT.ledge:
      stepLedge(w, i, bits);
      break;
    case ACT.getUp:
      h.vx = 0;
      if (h.t >= 24) h.act = ACT.free;
      break;
    default:
      h.vx = toward(h.vx, 0, 0.12);
  }
}

/** Left and right: full speed in a few steps, and turns that snap. */
export function walk(w: World, i: number, h: Hero, s: HeroStats, bits: number, share: number): void {
  const c = w.tune.control;
  // for a moment a wall kick knows better than the stick
  const dir = h.airMove === FREE.wallKick && h.airT < 9 ? 0 : dirX(bits);
  const fast = h.grounded && Math.abs(h.vx) > pps(s.run) * 0.6;
  if (fast && !dir && h.aimX) {
    h.stopT = 0;
    w.emit('stop', h.x, h.y, i, 0, Math.sign(h.vx));
  } else if (fast && dir * h.vx < 0 && h.turnT > 10) {
    h.turnT = 0;
    w.emit('turn', h.x, h.y, i, 0, dir);
  }
  // JARL gathers speed for as long as nothing stops him
  h.runT = dir && dir === Math.sign(h.vx || dir) ? Math.min(255, h.runT + 1) : 0;
  if (s.buildMs && h.grounded && h.runT === steps(s.buildMs)) w.emit('fullrun', h.x, h.y, i, 0, dir);
  let top = pps(s.run + (s.runMax - s.run) * Math.min(1, h.runT / Math.max(1, steps(s.buildMs)))) * share;
  for (const f of w.foes) if (f.cling === i + 1) top *= w.tune.sock.clingSlow;
  for (const z of w.zones) if (z.kind === ZONE.scent && Math.abs(z.x - h.x) < z.w / 2 + 6 && h.y > z.y - z.h) top *= 0.62;
  if (h.kind === HERO.ink && friendDown(w)) top *= w.tune.ink2.rush;
  if (h.kind === HERO.spider && juggles(w, h)) top *= w.tune.punt.walk;
  const air = h.grounded ? 1 : c.airControl;
  if (dir) {
    const speed = h.vx * dir;
    // a big charge in his hands makes INK slow to turn
    const loaded = h.kind === HERO.ink && h.charge > steps(w.tune.blast.mediumMs);
    const gain = (pps(s.run) / Math.max(1, steps(s.startMs))) * (speed < 0 ? (loaded ? w.tune.blast.turn : s.turnSnap) : 1) * air;
    h.vx = dir * (speed > top ? Math.max(top, speed - gain * 0.3) : Math.min(top, speed + gain));
    if (h.act === ACT.free && !(loaded && h.vx * dir < -0.05)) h.face = dir;
  } else {
    h.vx = toward(h.vx, 0, (pps(s.run) / Math.max(1, steps(s.stopMs))) * (h.grounded ? 1 : 0.35));
  }
  h.aimX = dir;
  h.aimY = dirY(bits);
}

function fall(w: World, i: number, h: Hero, s: HeroStats, bits: number): void {
  const c = w.tune.control;
  if (h.canCut && h.vy < 0 && !(bits & BTN.jump)) {
    h.vy *= c.jumpCut;
    h.canCut = 0;
  }
  const flying = stepFly(w, i, h, bits);
  if (stepDash(w, h) || flying) h.canCut = 0;
  const near = Math.abs(h.vy) < 0.9 && !h.grounded && h.act !== ACT.hurt;
  if (!dashing(w, h) && !flying) h.vy = Math.min(pps(c.maxFall), h.vy + gravityOf(s) * (near ? c.apexPull : h.vy > 0 ? c.fallPull : 1));
  const was = h.grounded;
  const hit = moveBody(w, h, (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).half, h.drop > 0);
  const top = c.ceiling + (topOf(w) ?? 0);
  if (h.y < top) {
    h.y = top;
    h.vy = Math.max(0, h.vy);
  }
  // a little room at both ends of the street, so nobody stands half off the screen
  leash(w, i);
  h.x = Math.max(24, Math.min(w.room.width - 24, h.x));
  if (hit > 1) {
    h.landT = 0;
    w.emit('land', h.x, h.y, i, hit);
  }
  refreshAir(w, i);
  keepHome(w, h);
  h.ledge = h.grounded ? steps(c.ledgeGraceMs) : was && h.vy < 0 ? 0 : less(h.ledge);
}

/** Remembers the last solid place he stood on, not something that moves or falls apart. */
function keepHome(w: World, h: Hero): void {
  if (!h.grounded || w.run.tick % 12 || Math.abs(roomBelow(w, h.x, h.y) - h.y) > 1) return;
  h.homeX = h.x;
  h.homeY = h.y;
}

/** A slow trickle of gas. Thick fog chokes it, so blowing the fog open pays for itself. */
function refill(w: World, h: Hero): void {
  if (h.act === ACT.down) return;
  const g = w.tune.gas;
  const share = 1 - fogThickness(w, h.x, h.y - 20) * (1 - g.foggy);
  h.gas = Math.min(100, h.gas + pps(g.trickle) * share * (w.room.practice ? 4 : 1));
}
