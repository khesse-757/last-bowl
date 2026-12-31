import { moveOf } from '../sim/attack';
import { onRoad, ROAD } from '../sim/openRoad';
import { signOf } from '../sim/signatures';
import { shotEvery } from '../sim/shots';
import { emoteSteps } from '../sim/emotes';
import { ACT, FREE, HERO, ZONE, type Hero } from '../sim/state';
import { isSky, skyPart } from '../sim/skyhammer';
import { BEATS } from '../sim/scenes/booth';
import { juggles, KNEE, PUNTED } from '../sim/punt';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { campAt } from '../sim/zones';
import { attackFrame, frameAt, frameOver, type SheetInfo } from './clips';

/** How many steps each hero takes to get over a landing: JARL lands with everything he has, COACH with a nod. */
const LANDING = [15, 7, 10, 6] as const;
/** The same for turning around and for stopping. */
const TURNING = [12, 9, 13, 6] as const;
const STOPPING = [13, 14, 11, 7] as const;
/** How long the drawing of each free air move lasts. */
const FREE_STEPS = [24, 18, 22, 11, 8, 18] as const;
const FREE_CLIPS = ['free', 'wallkick', 'free', 'free', 'free', 'free'] as const;

/** Pixels a hero covers per running drawing, so feet never slide. */
const STRIDE = [9.5, 10.5, 10.5, 10.5] as const;

/** A tap is not a charge yet. */
export const CHARGE_SHOWS = 9;

const COMBOS = [
  ['hammer1', 'hammer2', 'hammer3', 'hammerair', 'crouchhit'],
  ['jab1', 'jab2', 'jab3', 'jabair', 'crouchhit'],
  ['jab1', 'jab2', 'jab3', 'dive', 'crouchhit'],
] as const;

/** Picks the drawing for a hero from his state alone. No memory, so it works from a network snapshot too. */
export function heroFrame(w: World, h: Hero, info: SheetInfo): number {
  const clip = (name: string) => info.clips[name];
  const idle = info.clips.idle ?? { frames: [0], holds: [1] };
  const time = w.run.tick;
  switch (h.act) {
    case ACT.emote:
    case ACT.feast: {
      const asked = w.room.scene === 1 && w.run.part === 0 && w.run.partT > BEATS.not - 6;
      if (asked && h.kind === HERO.coach) return clip('shrug')?.frames[w.run.partT > BEATS.not ? 1 : 0] ?? 0;
      const c = clip(h.act === ACT.feast ? 'eat' : 'emote');
      if (c) return h.act === ACT.feast ? frameAt(c, h.t) : frameOver(c, h.t, emoteSteps(w, h));
      break;
    }
    case ACT.melee: {
      const sky = h.kind === 0 && isSky(h) ? skyFrame(h, info) : null;
      if (sky !== null) return sky;
      const m = moveOf(w, h);
      const c = clip(COMBOS[h.kind === 0 ? 0 : h.kind === 3 ? 2 : 1][h.combo - 1] ?? '');
      if (c) return attackFrame(c, h.t, steps(m.startMs), Math.min(40, steps(m.hitMs) + steps(m.endMs)));
      break;
    }
    case ACT.signature: {
      // up in the air he waits for it, and at the end he steps off and does not look back
      if (onRoad(h)) {
        const c = clip(h.t < ROAD.under - 8 ? 'free' : h.t < ROAD.off ? 'bike' : 'bikewave') ?? idle;
        return h.t < ROAD.under - 8 ? frameOver(c, h.t, ROAD.under - 8) : frameAt(c, h.t);
      }
      const { last } = signOf(h.kind);
      const c = clip(h.t >= last ? 'wait' : 'sign');
      if (c) return h.t >= last ? frameAt(c, time) : frameOver(c, h.t, last);
      break;
    }
    case ACT.support: {
      const c = clip('support');
      if (c) return frameOver(c, h.t, h.kind === 0 ? steps(w.tune.laugh.lastMs) : 26);
      break;
    }
    case ACT.hurt: {
      const c = clip('hurt');
      if (c) return frameOver(c, h.t, steps(w.tune.hurt.stunMs));
      break;
    }
    case ACT.down: {
      const c = clip('dazed');
      if (c) return frameAt(c, h.t);
      break;
    }
    case ACT.ledge: {
      const c = clip(h.combo ? 'pull' : 'hang');
      if (c) return h.combo ? frameOver(c, h.t, steps(w.tune.air.pullMs)) : frameAt(c, h.t);
      break;
    }
    case ACT.ride: {
      const saddle = w.room.scene === 5 && w.zones.some((z) => z.id === h.ride && z.kind === ZONE.plat);
      const c = clip(saddle ? (h.combo > 4 ? 'bikekick' : 'bike') : 'sit');
      if (c) return frameAt(c, h.t);
      break;
    }
    case ACT.getUp: {
      const c = clip('revive');
      if (c) return frameOver(c, h.t, 24);
      break;
    }
  }
  const boost = clip('boost');
  // the cards flicker before they give out
  const giving = h.fuel < 40 && h.fuel % 8 < 3;
  const disc = h.fly && !giving ? clip(h.shootT > 6 ? 'flyshoot' : 'fly') : undefined;
  if (disc) return h.shootT > 6 ? shootFrame(w, h, info, 'flyshoot') : frameAt(disc, time);
  const free = freeFrame(h, info);
  if (free !== null) return free;
  // INK with a shot in his hands
  const charging = h.kind === HERO.ink && h.charge > CHARGE_SHOWS;
  const { juggle, punt } = info.clips;
  if (juggle && juggles(w, h) && h.grounded && !h.crouch) return juggle.frames[kneeOf(w, h).frame] ?? 0;
  if (punt && h.heat === PUNTED && !h.ammo && h.shootT > 0) {
    const all = steps(w.tune.punt.restMs) + 10;
    return frameOver(punt, all - h.shootT, all);
  }
  if (!h.grounded) {
    if (h.boostT < 26 && boost) return frameOver(boost, h.boostT, 26);
    const shoot = h.shootT > 0 && clip('airshoot');
    if (shoot) return shootFrame(w, h, info, 'airshoot');
    const held = charging && clip('airhold');
    if (held) return frameAt(held, h.charge);
    const jump = clip('jump');
    // rising, hanging, falling: three drawings picked by speed
    if (jump) return jump.frames[h.vy < -1.4 ? 0 : h.vy < 1 ? 1 : 2] ?? 0;
    return clip('run')?.frames[2] ?? 0;
  }
  if (h.crouch) {
    const c = lowFrame(w, h, info);
    if (c !== null) return c;
  }
  const running = Math.abs(h.vx) > 0.35;
  const run = clip('run');
  const turn = clip('turn');
  const turning = TURNING[h.kind] ?? 9;
  if (h.turnT < turning && turn && !h.shootT) return frameOver(turn, h.turnT, turning);
  const stop = clip('stop');
  const stopping = STOPPING[h.kind] ?? 9;
  if (h.stopT < stopping && stop && !h.shootT && !h.aimX) return frameOver(stop, h.stopT, stopping);
  if (running && run) {
    const step = Math.floor((h.x * h.face) / (STRIDE[h.kind] ?? 10));
    const n = ((step % run.frames.length) + run.frames.length) % run.frames.length;
    const gun = h.shootT > 0 || charging ? clip('runshoot') : undefined;
    return (gun ?? run).frames[n] ?? 0;
  }
  const held = charging && clip('hold');
  if (held) return frameAt(held, h.charge);
  if (h.shootT > 0 && clip('shoot')) return shootFrame(w, h, info, 'shoot');
  const land = clip('land');
  const landing = LANDING[h.kind] ?? 9;
  if (h.landT < landing && land) return frameOver(land, h.landT, landing);
  const rise = clip('rise');
  if (h.riseT < 10 && rise) return frameOver(rise, h.riseT, 10);
  if (h.coughT > 60 && clip('cough')) return frameAt(clip('cough') ?? idle, 100 - h.coughT);
  // his ball is out there somewhere, and he is waiting for it
  if (h.kind === HERO.spider && !h.ammo && info.clips.waiting) return frameAt(info.clips.waiting, time);
  return frameAt(idle, time);
}

/** Which knee is up, and how high the ball is above it. */
export function kneeOf(w: World, h: Hero): { frame: number; high: number } {
  const n = h.charge - steps(w.tune.punt.holdMs) - 1;
  const u = (n % KNEE) / KNEE;
  return { frame: (Math.floor(n / KNEE) % 2) * 2 + (u > 0.3 && u < 0.84 ? 1 : 0), high: 4 * u * (1 - u) };
}

/** Hammer high, hammer first, hammer stuck. */
function skyFrame(h: Hero, info: SheetInfo): number | null {
  const { hammerair, skystuck } = info.clips;
  const part = skyPart(h);
  if (part === 2) return skystuck ? frameOver(skystuck, h.t, 16) : null;
  return hammerair?.frames[part ? 2 + (h.t % 6 < 3 ? 0 : 1) : h.t < 5 ? 0 : 1] ?? null;
}

/** The free move of the last few steps. INK has a drawing per direction. */
function freeFrame(h: Hero, info: SheetInfo): number | null {
  const last = FREE_STEPS[h.airMove] ?? 20;
  if (h.airT >= last || h.shootT || h.grounded || h.airMove === FREE.fly) return null;
  const dash = h.dashX ? (h.dashY < 0 ? 'dashrise' : h.dashY > 0 ? 'dashdive' : 'dash') : h.dashY > 0 ? 'dashdown' : 'dashup';
  const c = info.clips[h.airMove === FREE.dash ? dash : (FREE_CLIPS[h.airMove] ?? 'free')];
  return c ? frameOver(c, h.airT, last) : null;
}

/** Crouched: laying bricks, shooting, sitting at the camp, or just breathing. */
function lowFrame(w: World, h: Hero, info: SheetInfo): number | null {
  const { crouch, crouched, crouchshoot, crouchhold, place, sit } = info.clips;
  if (!crouched) return null;
  const laying = steps(w.tune.wall.restMs) - h.passiveT;
  const printMs = steps(w.tune.wall.printMs);
  if (h.kind === HERO.ink && h.charge > CHARGE_SHOWS && crouchhold) return frameAt(crouchhold, h.charge);
  if (h.shootT > 0 && crouchshoot) return shootFrame(w, h, info, 'crouchshoot');
  if (place && h.passiveT > 0 && laying < printMs && h.crouch > laying) return frameOver(place, laying, printMs);
  if (h.crouch < 10 && crouch) return frameOver(crouch, h.crouch, 10);
  return frameAt(sit && campAt(w, h) ? sit : crouched, w.run.tick);
}

function shootFrame(w: World, h: Hero, info: SheetInfo, name: string): number {
  const every = shotEvery(w, h.kind) + 10;
  const up = h.aimY < 0 ? info.clips[`${name}up`] : undefined;
  return frameOver(up ?? info.clips[name] ?? { frames: [0], holds: [1] }, every - h.shootT, every);
}
