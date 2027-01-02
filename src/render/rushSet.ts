import { balloonAt, FORGIVEN, MOVER } from '../sim/scenes/rush';
import { edgeAt, GOLD, LINES, ROOFS, SIGNS, SPOTS } from '../sim/scenes/rushCourse';
import { got } from '../sim/scenes/minute';
import { ropeAt } from '../sim/scenes/swing';
import { ACT, FOE, MODE, ZONE } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { board } from './furniture';

const INK = 0x120a20;
const WALLS = [0x3a2a5c, 0x45305f, 0x33305f] as const;
/** Only what the picture can show. */
const near = (w: World, x: number, more = 0): boolean => {
  const edge = edgeAt(w.run.partT);
  return x > edge - 200 - more && x < edge + 700 + more;
};
/** The lanterns that still hang there. A pair goes out together. */
export function* hanging(w: World): Generator<{ x: number; y: number; n: number }> {
  for (const [n, s] of SPOTS.entries()) {
    if (n < w.run.wave || got(w, n)) continue;
    yield { x: s.x, y: s.y, n };
    if (s.or) yield { ...s.or, n };
  }
}

/** Whole houses, because a roof needs something under it, and a glow behind every lantern. */
export function rushBack(to: Flat, w: World): void {
  const t = w.run.tick;
  ROOFS.forEach((r, n) => {
    if (!near(w, r.x + r.w / 2, r.w / 2)) return;
    to.box(r.x + 5, r.y + 10, r.w - 10, 330 - r.y, INK);
    to.box(r.x + 7, r.y + 10, r.w - 14, 330 - r.y, WALLS[n % 3]!);
    // who is still up
    for (let x = r.x + 20, k = 0; x < r.x + r.w - 26; x += 34, k++) {
      const lit = (k * 7 + n * 3) % 5 < 2;
      to.box(x, r.y + 24, 14, 18, INK);
      to.box(x + 2, r.y + 26, 10, 14, lit ? 0xffb14a : 0x241a40);
      to.box(x + 6, r.y + 26, 2, 14, INK);
    }
    // tiles, with a bright edge to land on
    to.box(r.x - 1, r.y - 1, r.w + 2, 13, INK);
    to.box(r.x, r.y, r.w, 11, 0x9c4636);
    for (let x = r.x + 4, k = 0; x < r.x + r.w - 2; x += 8, k++) to.box(x, r.y + (k % 2 ? 4 : 6), 1, 5, 0x5e2430);
    to.box(r.x, r.y, r.w, 3, 0xffb07a);
  });
  for (const l of LINES) {
    if (!near(w, l.x)) continue;
    for (const s of [-1, 1]) to.block(l.x + (s * l.w) / 2 - 2, l.y - 12, 4, 120, 0x66708c, 0xb9c4da);
  }
  // the crane holds its board from above
  for (const z of w.zones)
    if (z.kind === ZONE.plat && z.owner === MOVER.crane && near(w, z.x)) {
      to.line(z.x, -40, z.x, z.y - 26, 2, 0xb9c4da);
      for (const s of [-1, 1]) to.line(z.x, z.y - 26, z.x + s * (z.w / 2 - 4), z.y, 2, 0xb9c4da);
      to.block(z.x - z.w / 2, z.y, z.w, 8, 0xe0a020, 0xffe27a);
    }
  balloon(to, w);
  for (const l of hanging(w)) {
    if (!near(w, l.x)) continue;
    const r = 13 + Math.round(Math.sin(t * 0.1 + l.n));
    to.disc(l.x, l.y, r + 5, 0xffb14a, 0.13);
    to.disc(l.x, l.y, r, 0xffd34d, 0.2);
  }
}

function balloon(to: Flat, w: World): void {
  const { x, y } = balloonAt(w.run.part ? 3600 : w.run.partT);
  if (!near(w, x)) return;
  for (const s of [-1, 1]) to.line(x + s * 42, y, x + s * 30, y - 104, 1, 0xd8b88a);
  to.disc(x, y - 140, 47, INK);
  to.disc(x, y - 140, 45, 0xe5384f);
  for (const s of [-1, 1]) to.disc(x + s * 20, y - 140, 15, 0xfff6d8);
  to.block(x - 48, y, 96, 16, 0x8a5a3c, 0xd9a066);
}

/** In front of the roofs: what waits for everybody who falls. Bright lumps on top, and darker the deeper it gets. */
export function rushFront(to: Flat, w: World, left: number, width: number): void {
  const t = w.run.tick;
  const top = 258;
  const rows = [
    [0x5f7426, 14, 0.5, 46],
    [0x8fa032, 7, -0.35, 38],
    [0xb7c94a, 1, 0.7, 30],
    [0x48591f, -24, 0.4, 50],
  ] as const;
  for (const [color, high, pace, gap] of rows) {
    for (let x = Math.floor((left - 60) / gap) * gap; x < left + width + 60; x += gap)
      to.disc(x + ((t * pace) % gap), top + 12 - high + Math.sin(t * 0.05 + (x / gap) * 1.7) * 3, gap * 0.56, color);
    to.box(left - 8, top + 14 - high, width + 16, 120, color);
  }
}

export function rushSet(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  for (const l of LINES) if (near(w, l.x)) board(put, clip, 'line', l.x - l.w / 2, l.y, l.w);
  SIGNS.forEach((s, n) => {
    if (!near(w, s.x)) return;
    const rider = w.heroes.find((h) => h.on && h.act === ACT.ride && h.ride === n + 1);
    const end = rider ? ropeAt(n, rider.t) : { x: s.x + Math.sin(t * 0.05 + n) * 4, y: s.y + 34 };
    put('lantern', frameAt(clip('lantern', 'off'), t), end.x, end.y + 8, { tint: 0x7adfff });
  });
  for (const f of w.foes)
    if (f.kind === FOE.crate && (f.mode !== MODE.dying || f.t % 4 < 2)) put('crate', frameAt(clip('crate', 'whole'), t), f.x, f.y);
  for (const l of hanging(w))
    if (near(w, l.x)) put('lantern', frameAt(clip('lantern', 'on'), t + l.n * 9), l.x, l.y + 16, { rim: 0xfff0a0 });
  if (!w.run.b && w.run.mark < FORGIVEN && near(w, GOLD.x))
    for (const s of [-1, 0, 1])
      put('lantern', frameAt(clip('lantern', 'on'), t), GOLD.x + s * 9, GOLD.y + 16 + Math.abs(s) * 5, { tint: 0xffe27a, rim: 0xffffff });
}
