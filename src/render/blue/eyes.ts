import { eyesOf, isGold, isRed, LOWER } from '../../sim/scenes/blue/eyes';
import { LOOK } from '../../sim/scenes/blue/plan';
import { STEP } from '../../sim/scenes/finale';
import { FOE, type Foe } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';

/** One of its eyes, the way it is right now: shut and heavy, red and aiming, or gold and seeing stars. */
export function drawEye(w: World, f: Foe, put: Put, clip: ClipOf, dx = 0): void {
  const { tick } = w.run;
  const [x, y] = [f.x + dx + (f.flash > 0 ? Math.sin(tick * 1.7) * 3 : 0), f.y - LOWER];
  const still = (name: string): number => clip('mooneye', name).frames[0] ?? 0;
  if (!isRed(f) && !isGold(f) && w.run.part === STEP.stand) return awake(w, f, x, y, put, clip);
  if (!isRed(f) && !isGold(f)) {
    // it twitches a little when it has had nearly enough
    const twitch = f.flash > 0 || (f.bounces > LOOK.lids * 0.5 && tick % 40 < 5);
    return put('mooneye', still(twitch ? 'squint' : 'shut'), x, y);
  }
  // the lids go up in three drawings
  if (f.t < 9) return put('mooneye', clip('mooneye', 'open').frames[1 + Math.floor(f.t / 3)] ?? 0, x, y);
  const near = w.heroes.filter((h) => h.on).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  if (isGold(f)) {
    const left = LOOK.gold - f.t;
    // it blinks when it comes round again
    if (left < 40 && left % 12 < 5) return put('mooneye', still('squint'), x, y);
    put('mooneye', still('gold'), x, y);
    put('mooniris', frameAt(clip('mooniris', 'gold'), tick), x + Math.sin(tick * 0.09) * 9, y + Math.cos(tick * 0.12) * 4);
    for (let i = 0; i < 4; i++) {
      const a = tick * 0.06 + (i * Math.PI) / 2;
      put('fx', frameAt(clip('fx', 'dizzy'), tick + i * 9), x + Math.cos(a) * 58, y - 24 + Math.sin(a) * 13);
    }
    return;
  }
  put('mooneye', still('red'), x, y);
  const to = Math.max(-16, Math.min(16, ((near?.x ?? f.x) - f.x) / 10));
  put('mooniris', frameAt(clip('mooniris', 'red'), tick), x + to, y + 5);
}

/** The last stand: no more heavy lids. It looks at whoever is closest, and it blinks when that hurts. */
function awake(w: World, f: Foe, x: number, y: number, put: Put, clip: ClipOf): void {
  const { tick } = w.run;
  const blinks = f.flash > 0 || (tick + f.tag * 7) % 210 < 6;
  if (blinks) return put('mooneye', clip('mooneye', 'open').frames[1] ?? 0, x, y);
  put('mooneye', clip('mooneye', 'mad').frames[0] ?? 0, x, y);
  const near = w.heroes.filter((h) => h.on).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  put('moonpupil', clip('moonpupil', f.flash > 0 ? 'small' : 'loop').frames[0] ?? 0, x + Math.max(-15, Math.min(15, ((near?.x ?? x) - x) / 10)), y + 7); // prettier-ignore
}

/** `off` pieces of the mask are gone, and the first two of them had an eye on them. */
export const drawEyes = (w: World, put: Put, clip: ClipOf, dx = 0, off = 0): void =>
  eyesOf(w).forEach((f) => f.tag >= off && drawEye(w, f, put, clip, dx));

/** The soft side, for as long as you are in there with it. */
export function drawSoft(w: World, put: Put, clip: ClipOf): void {
  for (const f of w.foes)
    if (f.kind === FOE.belly) put('softside', frameAt(clip('softside', f.flash > 0 ? 'hurt' : 'loop'), w.run.tick), f.x, f.y + 4);
}
