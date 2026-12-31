import { SHOOK } from '../sim/scenes/kit';
import { HERS } from '../sim/scenes/bigCoo';
import { HOG_SEES } from '../sim/scenes/beats';
import { FOE_KEYS } from '../sim/combat';
import { flier } from '../sim/enemies';
import { EVERY, plateHigh, TRICK } from '../sim/enemies/washer';
import { BREATH } from '../sim/enemies/washerTricks';
import { lidless } from '../sim/enemies/rat';
import { CHAMP_SEES } from '../sim/scenes/beats';
import { AFTER, PART } from '../sim/scenes/block';
import { CHAMP } from '../sim/scenes/champ';
import { FOE, MODE, type Foe } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { frameAt, frameOver, type Clip } from './clips';

/** Picks the drawing for a foe from its state alone. */
export function foeFrame(f: Foe, w: World, clip: (name: string) => Clip): number {
  // asleep on the bell as if it were an egg
  if (f.kind === FOE.coo && f.tag === SHOOK)
    return frameAt(
      clip(f.mode === MODE.dazed ? 'dazed' : Math.abs(f.x - HERS.x) > 5 || w.room.scene !== 4 || f.y < 200 ? 'walk' : 'sleep'),
      w.run.tick,
    );
  if (f.kind === FOE.hog && f.tag === SHOOK && f.mode === MODE.calm)
    return frameAt(clip(w.run.partT > HOG_SEES.salute && w.run.partT < HOG_SEES.off ? 'salute' : 'idle'), w.run.tick);
  if (f.kind === FOE.coo && f.mode === MODE.calm) return frameAt(clip('idle'), w.run.tick);
  if (f.kind === FOE.moon && f.mode === MODE.calm) return frameAt(clip('idle'), w.run.tick);
  const t = w.tune;
  switch (f.kind) {
    case FOE.dummy:
      return f.stun > 0 ? frameOver(clip('hurt'), 30 - f.stun, 30) : frameAt(clip('idle'), w.run.tick);
    case FOE.sock: {
      if (f.mode === MODE.warn) return frameOver(clip('warn'), f.t, steps(t.sock.warnMs));
      if (f.mode === MODE.cling) return frameAt(clip('cling'), f.t);
      if (f.mode === MODE.thrown || f.mode === MODE.stunned || f.mode === MODE.dying) return frameAt(clip('hurt'), f.t);
      if (f.mode === MODE.act) return frameAt(clip('leap'), f.t, false);
      return f.grounded ? frameAt(clip('idle'), w.run.tick + f.id * 11) : (clip('hop').frames[f.vy < 0 ? 0 : 1] ?? 0);
    }
    case FOE.cologne: {
      if (f.mode === MODE.warn || f.mode === MODE.warnSlam) return frameOver(clip('warn'), f.t, steps(t.cologne.warnMs));
      if (f.mode === MODE.act) return frameOver(clip('spray'), f.t, 26);
      if (f.mode === MODE.thrown || f.mode === MODE.stunned || f.mode === MODE.dying) return frameOver(clip('hurt'), f.t, 16);
      return Math.abs(f.vx) > 0.2 ? frameAt(clip('walk'), f.t) : frameAt(clip('idle'), w.run.tick);
    }
    default:
      return f.kind === FOE.cheese || f.kind === FOE.halfCheese ? cheeseFrame(f, w, clip) : smallFrame(f, w, clip);
  }
}

function cheeseFrame(f: Foe, w: World, clip: (name: string) => Clip): number {
  const t = w.tune;
  const s = f.kind === FOE.cheese ? t.cheese : t.halfCheese;
  if (f.mode === MODE.warn) return frameOver(clip('warn'), f.t, steps(s.warnMs));
  if (f.mode === MODE.warnSlam) return frameOver(clip('crouch'), f.t, steps(s.warnMs));
  if (f.mode === MODE.act || (f.mode === MODE.calm && f.grounded && Math.abs(f.vx) > 1.2)) {
    const roll = clip('roll');
    const n = Math.floor((f.x * f.face) / 9) % roll.frames.length;
    return roll.frames[(n + roll.frames.length) % roll.frames.length] ?? 0;
  }
  if (f.mode === MODE.slam || f.mode === MODE.dying) return frameAt(clip('air'), f.t);
  if (f.mode === MODE.dazed) return frameAt(clip('dazed'), f.t);
  if (f.grounded && f.t < 10 && f.rest > 30) return clip('squash').frames[0] ?? 0;
  return frameAt(clip('idle'), w.run.tick);
}

/** The small ones share one way of moving through their clips. What is special about each is in `special`. */
function smallFrame(f: Foe, w: World, clip: (name: string) => Clip): number {
  if (f.kind === FOE.champ && w.run.part === PART.friend) return afterwards(w, clip);
  if (f.kind === FOE.champ && f.cling && f.mode === MODE.act && f.bounces === CHAMP.hug) return frameAt(clip('hug'), f.t);
  if (f.kind === FOE.dog && f.tag) return frameAt(clip(f.mode === MODE.act ? 'bite' : Math.abs(f.vx) > 0.4 ? 'run' : 'sit'), w.run.tick);
  if (
    f.kind === FOE.champ ||
    f.kind === FOE.coo ||
    f.kind === FOE.moon ||
    f.kind === FOE.washer ||
    f.kind === FOE.crop ||
    f.kind === FOE.hog
  )
    return bossFrame(f, w, clip);
  const own = clip(special(f));
  if (f.kind === FOE.can && f.tag && f.mode === MODE.calm) return frameAt(clip('act'), f.t);
  switch (f.mode) {
    case MODE.warn:
    case MODE.warnSlam:
      // fliers never stop moving, everybody else winds up once
      return flier(f) ? frameAt(own, f.t) : frameOver(own, f.t, steps(w.tune[FOE_KEYS[f.kind] ?? 'sock'].warnMs));
    case MODE.act:
      return f.kind === FOE.raccoon ? frameOver(own, f.t, 18) : frameAt(own, f.t);
    case MODE.calm:
      return frameAt(own, f.kind === FOE.bug && f.tag ? f.t : w.run.tick + f.id * 7);
    default:
      return frameAt(own, f.t);
  }
}

/** Their warnings are numbered like their tricks, so the drawing says what is coming. */
function bossFrame(f: Foe, w: World, clip: (name: string) => Clip): number {
  const washes = f.kind === FOE.washer;
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) return frameAt(clip(`warn${f.bounces}`), f.t);
  if (f.mode === MODE.slam) return frameAt(clip('slam'), f.t);
  if (f.mode === MODE.dazed) return frameAt(clip('dazed'), f.t);
  if (f.mode === MODE.dying) return frameAt(clip('hurt'), f.t);
  if (f.mode !== MODE.act)
    return frameAt(
      clip(!washes && f.kind !== FOE.champ && f.kind !== FOE.moon ? (f.cling ? 'carry' : 'idle') : Math.abs(f.vx) > 0.2 ? 'walk' : 'idle'),
      w.run.tick,
    );
  if (!washes) return frameAt(clip(`act${f.bounces}`), f.t);
  if (f.bounces === TRICK.breath) return frameAt(clip(f.t < BREATH.in ? 'suck' : 'snap'), f.t);
  if (f.bounces === TRICK.forks) return frameAt(clip('forks'), f.t);
  if (f.bounces === TRICK.spin) return frameAt(clip('spin'), f.t);
  return frameAt(clip(plateHigh(Math.floor((f.t + 12) / EVERY), f) ? 'high' : 'low'), f.t);
}

/** The Champ after the last bell: flat, up, a handshake, and soap. */
function afterwards(w: World, clip: (name: string) => Clip): number {
  const { partT } = w.run;
  const moves = Math.abs(w.foes.find((f) => f.kind === FOE.champ)?.vx ?? 0) > 0.4;
  if (partT < AFTER.up) return frameAt(clip('down'), partT);
  // from the first taste on he is a much smaller man
  if (partT > CHAMP_SEES.from + 40 && partT < AFTER.shake && !moves) return frameAt(clip('sorry'), partT);
  if (partT < AFTER.shake) return frameAt(clip(moves ? 'walk' : 'idle'), partT);
  if (partT < AFTER.shower) return frameAt(clip('shake'), partT);
  return frameAt(clip(partT < AFTER.done - 60 ? 'wash' : 'clean'), partT);
}

function special(f: Foe): string {
  const name =
    f.mode === MODE.warn || f.mode === MODE.warnSlam
      ? 'warn'
      : f.mode === MODE.act
        ? 'act'
        : f.mode === MODE.dazed
          ? 'dazed'
          : f.mode !== MODE.calm
            ? 'hurt'
            : flier(f) || Math.abs(f.vx) < 0.2
              ? 'idle'
              : 'walk';
  if (f.kind === FOE.rat && lidless(f)) return `${name}bare`;
  if (f.kind === FOE.bug && f.tag && f.mode === MODE.calm) return 'hide';
  if (f.kind === FOE.flies && f.tag) return 'gap';
  return name;
}
