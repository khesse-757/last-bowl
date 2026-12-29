import { moveOf } from '../sim/attack';
import { emoteSteps } from '../sim/emotes';
import { ACT, type Hero } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { campAt } from '../sim/zones';
import { attackFrame, frameAt, frameOver, type SheetInfo } from './clips';

/** Pixels a hero covers per running drawing, so feet never slide. */
const STRIDE = [9.5, 10.5, 10.5, 10.5] as const;

const COMBOS = [
  ['hammer1', 'hammer2', 'hammer3', 'hammerair', 'crouchhit'],
  ['jab1', 'jab2', 'jab3', 'jabair', 'crouchhit'],
] as const;

/** Picks the drawing for a hero from his state alone. No memory, so it works from a network snapshot too. */
export function heroFrame(w: World, h: Hero, info: SheetInfo): number {
  const clip = (name: string) => info.clips[name];
  const idle = info.clips.idle ?? { frames: [0], holds: [1] };
  const time = w.run.tick;
  switch (h.act) {
    case ACT.emote:
    case ACT.feast: {
      const c = clip(h.act === ACT.feast ? 'eat' : 'emote');
      if (c) return h.act === ACT.feast ? frameAt(c, h.t) : frameOver(c, h.t, emoteSteps(w, h));
      break;
    }
    case ACT.melee: {
      const m = moveOf(w, h);
      const c = clip(COMBOS[h.kind === 0 ? 0 : 1][h.combo - 1] ?? '');
      if (c) return attackFrame(c, h.t, steps(m.startMs), steps(m.hitMs) + steps(m.endMs));
      break;
    }
    case ACT.support:
    case ACT.charge: {
      const c = clip(h.act === ACT.charge ? 'charge' : 'support');
      if (c) return h.act === ACT.charge ? frameAt(c, h.t) : frameOver(c, h.t, h.kind === 0 ? steps(w.tune.laugh.lastMs) : 26);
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
    case ACT.getUp: {
      const c = clip('revive');
      if (c) return frameOver(c, h.t, 24);
      break;
    }
  }
  const boost = clip('boost');
  if (!h.grounded) {
    if (h.boostT < 26 && boost) return frameOver(boost, h.boostT, 26);
    const shoot = h.shootT > 0 && clip('airshoot');
    if (shoot) return shootFrame(w, h, info, 'airshoot');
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
  if (running && run) {
    const step = Math.floor((h.x * h.face) / (STRIDE[h.kind] ?? 10));
    const n = ((step % run.frames.length) + run.frames.length) % run.frames.length;
    const gun = h.shootT > 0 ? clip('runshoot') : undefined;
    return (gun ?? run).frames[n] ?? 0;
  }
  if (h.shootT > 0 && clip('shoot')) return shootFrame(w, h, info, 'shoot');
  const land = clip('land');
  if (h.landT < 9 && land) return frameOver(land, h.landT, 9);
  const rise = clip('rise');
  if (h.riseT < 10 && rise) return frameOver(rise, h.riseT, 10);
  if (h.coughT > 60 && clip('cough')) return frameAt(clip('cough') ?? idle, 100 - h.coughT);
  return frameAt(idle, time);
}

/** Crouched: laying bricks, shooting, sitting at the camp, or just breathing. */
function lowFrame(w: World, h: Hero, info: SheetInfo): number | null {
  const { crouch, crouched, crouchshoot, place, sit } = info.clips;
  if (!crouched) return null;
  const laying = steps(w.tune.wall.restMs) - h.passiveT;
  const printMs = steps(w.tune.wall.printMs);
  if (h.shootT > 0 && crouchshoot) return shootFrame(w, h, info, 'crouchshoot');
  if (place && h.passiveT > 0 && laying < printMs && h.crouch > laying) return frameOver(place, laying, printMs);
  if (h.crouch < 10 && crouch) return frameOver(crouch, h.crouch, 10);
  return frameAt(sit && campAt(w, h) ? sit : crouched, w.run.tick);
}

function shootFrame(w: World, h: Hero, info: SheetInfo, name: string): number {
  const every = steps(h.kind === 0 ? w.tune.bricks.everyMs : w.tune.cards.everyMs) + 10;
  const up = h.aimY < 0 ? info.clips[`${name}up`] : undefined;
  return frameOver(up ?? info.clips[name] ?? { frames: [0], holds: [1] }, every - h.shootT, every);
}
