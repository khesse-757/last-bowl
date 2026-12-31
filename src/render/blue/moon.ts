import { holeOf, gunsOf } from '../../sim/scenes/blue/guns';
import { isHot, isUp, woksOf } from '../../sim/scenes/blue/beam';
import { BEAM, EYE, GUNS, OWN, RISES, rindAt, SLAM } from '../../sim/scenes/blue/plan';
import { skyOf } from '../../sim/scenes/blue/weapons';
import { SUMMIT, STEP } from '../../sim/scenes/finale';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';
import { drawEyes, drawSoft } from './eyes';

export const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const isBlue = (w: World): boolean => w.room.scene === 8 && w.run.part >= STEP.rises && w.run.part <= STEP.last;

/** A thing that is part of the place. */
export const behind =
  (put: Put): Put =>
  (name, frame, x, y, more) =>
    put(name, frame, x, y, more, true);

/** The picture of the rind starts here, in strips this wide. */
const [LEFT, STRIP, STRIPS] = [-36, 32, 26];

/** How low the lip hangs: it leans over the street when it comes, and it leaves the same way. */
export function lowOf(w: World): number {
  const { part, partT: t, b } = w.run;
  if (part === STEP.rises) {
    const u = 1 - share(t, RISES.there - 56, RISES.there);
    return -150 * u * u * u;
  }
  // up and away, from wherever it hung
  if (part === STEP.breath) return b * (1 - share(t, 0, 70)) - t * 0.35 - 0.007 * Math.max(0, t - 50) ** 2;
  if (part === STEP.climb) return SUMMIT - 150;
  return part === STEP.siege ? b : 0;
}

/** The upper half of the picture. In a slam all of it comes down, and one crater is deep enough to stand in. */
export function moonNear(w: World, front: Put, clip: ClipOf, low = lowOf(w)): void {
  const put = behind(front);
  const { part, partT: t, tick } = w.run;
  if (part === STEP.rises && t < RISES.there - 58) return;
  const sky = skyOf(w);
  const { frames } = clip('rind', 'strip');
  const guns = gunsOf(w);
  for (let n = 0; n < STRIPS; n++) {
    const x = LEFT + n * STRIP;
    const mid = x + STRIP / 2;
    // it shivers where it was hit
    const hurt = guns.find((f) => f.flash > 0 && Math.abs(f.x - mid) < 90);
    const wave = Math.sin(tick * 0.035 + n * 0.45) * 1.4 + (hurt ? Math.sin(tick * 1.3 + n * 1.5) * 4 : 0);
    // on its side you can see how thick it is
    if (part === STEP.leap) put('rind', frames[n] ?? 0, x, low - 240);
    put('rind', frames[n] ?? 0, x, low + wave);
  }
  // the crater you should be standing in: it opens long before anything falls, and closes on the way up
  if (sky) {
    const wide = share(sky.t, SLAM.skip - 50, SLAM.skip + 20) * (1 - share(sky.t, SLAM.up, SLAM.gone - 8));
    const name = `c${Math.min(3, w.crew - 1)}`;
    if (wide > 0) put('cave', clip('cave', name).frames[Math.min(3, Math.floor(wide * 3.99))] ?? 0, sky.x, rindAt(sky.x, low) + 3);
  }
  const gone = GUNS.filter((_, n) => !guns.some((f) => f.tag === n + 1));
  if (part !== STEP.rises) for (const x of gone) put('tornrind', frameAt(clip('tornrind', 'loop'), tick + x), x, rindAt(x, low) - 16);
  if (part === STEP.rises)
    GUNS.forEach((x, n) => t > RISES.finds + n * 9 && put('moongun', frameAt(clip('moongun', 'idle0'), tick + n * 20), x, rindAt(x, low)));
  if (part === STEP.siege) drawEyes(w, put, clip);
  else if (part !== STEP.rises || t >= RISES.there - 58) eye(w, put, clip, low);
  if (part !== STEP.siege) return;
  drawSoft(w, put, clip);
  for (const f of guns) {
    const hot = zonesOf(w, ZONE.beam, f.tag)[0];
    const mood = f.flash > 0 ? 'hurt' : hot ? (hot.t < BEAM.fires ? 'warn' : 'fire') : 'idle';
    const worn = Math.min(2, Math.floor((1 - f.hp / f.max) * 3));
    put('moongun', frameAt(clip('moongun', `${mood}${worn}`), tick + f.id * 13), f.x, f.y);
  }
}

/** It looks at whoever is nearest to the middle, and it does not like what comes back. */
function eye(w: World, put: Put, clip: ClipOf, low: number): void {
  const { part, partT: t, tick } = w.run;
  const y = EYE.y + low;
  if (part === STEP.rises && t < RISES.opens + 12) {
    const frames = clip('mooneye', 'open').frames;
    return put('mooneye', frames[t < RISES.opens ? 0 : Math.min(3, Math.floor((t - RISES.opens) / 4))] ?? 0, EYE.x, y);
  }
  const mood = part >= STEP.climb ? 'mad' : 'loop';
  const of = clip('mooneye', mood);
  const lids = frameAt(of, tick);
  put('mooneye', lids, EYE.x, y);
  // no pupil behind closed lids
  if (lids !== of.frames[0]) return;
  const near = w.heroes.filter((h) => h.on).sort((a, b) => Math.abs(a.x - EYE.x) - Math.abs(b.x - EYE.x))[0];
  const looks = part === STEP.rises && t < RISES.finds;
  const x = looks ? Math.sin((t - RISES.looks) * 0.08) * 17 : Math.max(-17, Math.min(17, ((near?.x ?? EYE.x) - EYE.x) / 14));
  put('moonpupil', clip('moonpupil', looks ? 'loop' : 'small').frames[0] ?? 0, EYE.x + x, y + (looks ? 0 : 6));
}

/** What it left on the street, and what the shop put there against it. */
export function street(w: World, put: Put, clip: ClipOf): void {
  const { tick, part, partT } = w.run;
  const goes = part === STEP.breath || part === STEP.climb;
  if (part !== STEP.siege && part !== STEP.inside && part !== STEP.deeper && !goes) return;
  if (part === STEP.siege || goes) {
    for (const z of zonesOf(w, ZONE.plat)) {
      if (z.owner < OWN.slab || z.owner > OWN.hole || z.y > 400) continue;
      put('slab', clip('slab', Math.abs(z.w) > 110 ? 'roof' : 'ramp').frames[0] ?? 0, z.x, z.y);
    }
    const hole = holeOf(w);
    if (hole && (part === STEP.siege || goes)) put('pothole', frameAt(clip('pothole', 'loop'), tick), hole.x, 236);
  }
  for (const f of woksOf(w)) {
    const sheet = f.tag ? 'dinnerbell' : 'wok';
    const pose = isHot(f) ? 'glow' : !isUp(f) ? 'down' : f.t < 5 ? 'flip' : f.rest ? 'hot' : 'up';
    // it glints while a line is on its way
    const y = f.y - (part === STEP.breath ? 0.03 * Math.max(0, partT - 40) ** 2 : 0);
    const wanted = !isUp(f) && !isHot(f) && zonesOf(w, ZONE.beam).length > 0 && tick % 16 < 8;
    put(sheet, frameAt(clip(sheet, pose), f.t), f.x, y + 1, { rim: wanted ? 0xffe27a : undefined });
    // steam says how long
    if (isHot(f) && tick % 3) for (const k of [0, 1, 2]) put('fx', frameAt(clip('fx', 'dust'), tick + k * 20), f.x - 12 + k * 12, f.y - 26 - ((tick + k * 22) % 34), { alpha: 0.8, tint: 0xfff0d0 }); // prettier-ignore
  }
}
