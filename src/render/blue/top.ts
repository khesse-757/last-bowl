import { RUN, UP } from '../../sim/scenes/blue/plan';
import { gunsOf } from '../../sim/scenes/blue/guns';
import { curve, PIT, pits } from '../../sim/scenes/blue/surface';
import { zonesOf } from '../../sim/scenes/kit';
import { ZONE } from '../../sim/state';
import type { World } from '../../sim/world';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';
import type { Flat } from '../blocks/flat';
import { STEP } from '../../sim/scenes/finale';
import { behind, share } from './moon';

const [STRIP, STRIPS] = [16, 48];

/** Night, stars, and what is inside a crater. */
export function topSky(flat: Flat, w: World, left: number, width: number): void {
  const far = w.run.a;
  // it comes out of the night they jumped through
  const comes = w.run.part === STEP.surface ? share(w.run.partT, 0, 30) : 1;
  const to = {
    box: (x: number, y: number, wide: number, high: number, color: number, alpha = 1): void =>
      flat.box(x, y + UP, wide, high, color, alpha * comes),
  };
  to.box(left - 4, -50, width + 8, 340, 0x0a0822);
  // every step of the night begins with a few thin lines
  for (const [y, color] of [
    [56, 0x0f0c30],
    [104, 0x131038],
    [146, 0x191648],
  ] as const) {
    to.box(left - 4, y, width + 8, 290 - y, color);
    for (const up of [2, 5, 9]) to.box(left - 4, y - up, width + 8, 1, color);
  }
  for (let i = 0; i < 90; i++) {
    const x = left + ((((i * 97 - far * (0.04 + (i % 3) * 0.03)) % width) + width) % width);
    const big = i % 11 === 0;
    to.box(x, (i * 53) % 176, big ? 2 : 1, big ? 2 : 1, i % 4 ? 0xd6cbff : 0x8fd8ff, i % 5 === w.run.tick % 5 ? 0.4 : 0.9);
  }
}

/** The ball you run on, the town below it, and whatever comes over the horizon. */
export function topGround(w: World, front: Put, clip: ClipOf, left: number, width: number): void {
  const put = behind(front);
  const { a, tick, part, partT } = w.run;
  put('farhome', 0, 430 - a * 0.012, UP + 158 + Math.min(18, w.run.partT * 0.01));
  // that is where we are going, from the first step on
  const near = Math.min(1, partT / RUN.long);
  const at = left + width - 128;
  if (part === STEP.surface && partT < RUN.long + 70)
    put(
      'horizoneye',
      clip('horizoneye', 'grow').frames[Math.min(11, Math.floor(near * 12))] ?? 0,
      at,
      curve(at) + 16 - 12 * (1 - near) + Math.max(0, partT - RUN.long) * 2 + (1 - share(partT, 0, 50)) * 40,
    );
  const { frames } = clip('moonground', 'strip');
  const holes = pits(w);
  const first = Math.floor((left + a) / STRIP) - 1;
  for (let n = first; n * STRIP - a < left + width + STRIP; n++) {
    const x = n * STRIP - a;
    const mid = x + STRIP / 2;
    const hole = holes.find((z) => Math.abs(mid - z.x) < z.w / 2 - 2);
    if (hole) {
      // an eye is white, then red, then you are in it
      const deep = hole.w / 2 - Math.abs(mid - hole.x);
      const kind = hole.owner !== PIT.eye ? 'hole' : deep < 60 ? 'white' : deep < 130 ? 'red' : 'dark';
      put('hollow', clip('hollow', kind).frames[0] ?? 0, x, curve(mid) + 1);
      continue;
    }
    if (part === STEP.leap) put('moonground', frames[((n % STRIPS) + STRIPS) % STRIPS] ?? 0, x, curve(mid) + 98);
    put('moonground', frames[((n % STRIPS) + STRIPS) % STRIPS] ?? 0, x, curve(mid) + 1);
  }
  for (const z of holes)
    for (const s of [-1, 1] as const) {
      const x = z.x + (s * z.w) / 2;
      if (x > left - 40 && x < left + width + 40) put('pitedge', 0, x, curve(x) + 1, { face: -s });
    }
  for (const f of gunsOf(w)) {
    const [z] = zonesOf(w, ZONE.beam, f.tag);
    front('turret', frameAt(clip('turret', !z ? 'idle' : z.t < 108 ? 'warn' : 'fire'), tick), f.x, f.y + 2, { flash: f.flash > 0 });
  }
  if (w.run.partT > RUN.long && tick % 30 < 20) put('fx', frameAt(clip('fx', 'warn'), tick), left + width - 40, UP + 150);
}
