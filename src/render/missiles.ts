import { FOE_SIZE } from '../sim/body';
import { MUZZLE } from '../sim/enemies/bug';
import { landingOf } from '../sim/missiles';
import { FOE, MISSILE, MODE } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { forkFrame, isFork } from './washRoom';

export const MISSILE_CLIPS = ['pellet', 'egg', 'bottle', 'plate', 'sneaker', 'bag', 'fork'] as const;

/** Everything in the air that is not ours: red while it is coming, gold once somebody sent it back. */
export function drawMissiles(w: World, put: Put, clip: ClipOf): void {
  for (const m of w.missiles) {
    const land = landingOf(w, m);
    // the ring closes as it comes down
    if (land) put('target', clip('target', 'close').frames[Math.min(4, Math.floor(land.left / 11))] ?? 0, land.x, land.y - 1);
    const name = MISSILE_CLIPS[m.kind] ?? 'pellet';
    const rim = m.back ? 0xffd34d : m.kind === MISSILE.pellet ? undefined : w.run.tick % 16 < 8 ? 0xff2a3c : 0xff8a6a;
    if (isFork(m.kind)) {
      put('missiles', clip('missiles', name).frames[forkFrame(m.vx, m.vy)] ?? 0, m.x, m.y, { rim });
      continue;
    }
    if (m.kind === MISSILE.junk) {
      put('junk', frameAt(clip('junk', 'spin'), m.t), m.x, m.y, { rim });
      continue;
    }
    if (m.kind === MISSILE.curd || m.kind === MISSILE.pod) {
      const thing = m.kind === MISSILE.curd ? 'curd' : 'pod';
      put(thing, frameAt(clip(thing, 'spin'), m.t), m.x, m.y - 9, { face: Math.sign(m.vx) || 1, rim });
      continue;
    }
    if (m.kind === MISSILE.wheel || m.kind === MISSILE.grater) {
      const thing = m.kind === MISSILE.wheel ? 'cheeseball' : 'grater';
      put(thing, frameAt(clip(thing, 'spin'), m.t), m.x, m.y - (m.kind === MISSILE.wheel ? 9 : 4), { face: Math.sign(m.vx) || 1, rim });
      continue;
    }
    if (m.kind === MISSILE.roll) {
      put('roll', frameAt(clip('roll', 'spin'), m.t), m.x, m.y, { face: -Math.sign(m.vx) || 1, rim });
      continue;
    }
    const sheet = m.kind >= MISSILE.sneaker ? 'dropped' : 'missiles';
    put(sheet, frameAt(clip(sheet, name), m.t * 1.5), m.x, m.y, { face: Math.sign(m.vx) || 1, rim });
  }
  aimLines(w, put, clip);
}

/** A Stink Bug shows you exactly where the shots will go. It blinks faster and faster. */
function aimLines(w: World, put: Put, clip: ClipOf): void {
  const { frames } = clip('aim', 'dash');
  for (const f of w.foes) {
    if (f.kind !== FOE.bug || f.mode !== MODE.warn) continue;
    const share = f.t / steps(w.tune.bug.warnMs);
    const lit = share > 0.6 ? f.t % 6 < 3 : f.t % 14 < 7;
    const from = (FOE_SIZE[FOE.bug]?.half ?? 11) + 18;
    for (let n = 0; n < 5 + share * 22; n++) put('aim', frames[lit ? 1 : 0] ?? 0, f.x + f.face * (from + n * 12), f.y - MUZZLE);
  }
}
