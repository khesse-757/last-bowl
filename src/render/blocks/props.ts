import { FOE, MODE, ZONE, type Foe } from '../../sim/state';
import type { World } from '../../sim/world';
import type { Flat } from './flat';

export const PAINT = { wood: 0x8a5a3c, woodTop: 0xd9a066, steel: 0x66708c, steelTop: 0xb9c4da, red: 0xe5384f, gold: 0xffd34d, cream: 0xfff6d8, ink: 0x120a20, green: 0x9be12f, pink: 0xff8fb8 } as const; // prettier-ignore

/** The boards of the finale come and go between two fights. They never blink in or out: the drawing remembers them for a moment. */
const shown = new Map<string, { x: number; y: number; w: number; u: number }>();
let last = 0;
function boards(to: Flat, w: World): void {
  const { tick } = w.run;
  const by = tick - last;
  last = tick;
  const now = w.zones.filter((z) => z.kind === ZONE.plat && z.owner === 1);
  const key = (z: { x: number; y: number }) => `${Math.round(z.x)} ${Math.round(z.y)}`;
  const fresh = by < 0 || by > 60;
  if (fresh) shown.clear();
  for (const z of now) if (!shown.has(key(z))) shown.set(key(z), { x: z.x, y: z.y, w: z.w, u: fresh ? 1 : 0 });
  const here = new Set(now.map(key));
  for (const [k, z] of shown) {
    z.u = Math.max(0, Math.min(1, z.u + ((here.has(k) ? 1 : -1) * Math.max(0, by)) / 22));
    if (!z.u && !here.has(k)) shown.delete(k);
    else to.block(z.x - z.w / 2, z.y + (1 - z.u) * 10, z.w, 8, 0xd98a2f, 0xffe08a, 0x120a20, z.u);
  }
}

/** The furniture everybody stands on or bumps into. The same look in every scene, so it reads at once. */
export function props(to: Flat, w: World): void {
  if (w.room.scene === 8) boards(to, w);
  for (const p of w.room.platforms) if (!p.look) to.block(p.x, p.y, p.w, 7, 0x5a4378, 0xc9a0dc);
  for (const z of w.zones) {
    const x = z.x - z.w / 2;
    if (z.kind === ZONE.plat && w.room.scene !== 3 && w.room.scene !== 2 && z.owner !== 9 && z.owner !== 8)
      if (w.room.scene !== 8 || z.owner !== 1) to.block(x, z.y, z.w, 8, 0xd98a2f, 0xffe08a);
    if (z.kind === ZONE.solid && z.owner === 2) fridge(to, z.x, z.y, z.w, z.h);
    if (z.kind === ZONE.spring && z.owner !== 0 && w.room.scene !== 3) {
      const n = Math.max(3, Math.round(z.w / 10));
      for (let i = 0; i < n; i++) to.box(x + (i * z.w) / n, z.y, z.w / n, 7, i % 2 ? 0xfff6d8 : 0xe5384f);
      to.box(x, z.y + 7, z.w, 2, PAINT.ink);
    }
    if (z.kind === ZONE.hazard && z.owner === 1) {
      to.box(x - 1, z.y - z.h / 2 - 3, z.w + 2, 7, PAINT.ink);
      to.box(x, z.y - z.h / 2 - 2, z.w, 5, PAINT.cream);
      to.box(x + 3, z.y - z.h / 2 - 1, z.w - 6, 2, 0x5d93ff);
    }
  }
}

function fridge(to: Flat, x: number, y: number, w: number, h: number): void {
  to.block(x - w / 2, y - h, w, h - 3, 0xdce6f2, 0xffffff);
  to.box(x - w / 2 + 3, y - h + 8, 3, 18, PAINT.steel);
  for (const s of [-1, 1]) to.disc(x + s * 5, y - 2, 2, PAINT.ink);
  // somebody drew an arrow on it
  to.box(x - 4, y - 26, 8, 2, PAINT.red);
  to.box(x + 2, y - 28, 2, 6, PAINT.red);
}

/** Things that can be hit and have no drawing of their own yet. */
export function gadgets(to: Flat, w: World): void {
  const t = w.run.tick;
  for (const f of w.foes) {
    if (f.kind < FOE.lever || (f.mode === MODE.dying && f.t % 4 < 2)) continue;
    const white = f.flash > 0;
    if (f.kind === FOE.pigeon) pigeon(to, f, t);
    else if (f.kind === FOE.scooter) scooter(to, f, t, white);
    else if (f.kind === FOE.string) string(to, f, t, white);
  }
}

function pigeon(to: Flat, f: Foe, t: number): void {
  const up = Math.floor(t / 6 + f.id) % 2;
  to.disc(f.x, f.y - 7, 6, PAINT.ink);
  to.disc(f.x, f.y - 7, 5, 0x9fb0cc);
  to.disc(f.x + f.face * 6, f.y - 11, 3, 0x66d0b0);
  to.box(f.x + f.face * 9, f.y - 11, 3, 2, PAINT.gold);
  to.box(f.x - 6, up ? f.y - 17 : f.y - 7, 9, 5, 0x66708c);
  cake(to, f.x, f.y + 9);
}

function scooter(to: Flat, f: Foe, t: number, white: boolean): void {
  for (const s of [-1, 1]) {
    to.disc(f.x + s * 14, f.y - 6, 6, PAINT.ink);
    to.box(f.x + s * 14 - 1 + (Math.floor(t / 2) % 3) - 1, f.y - 7, 2, 2, PAINT.steelTop);
  }
  to.block(f.x - 16, f.y - 16, 32, 7, white ? 0xffffff : 0x35b36b, 0x9af0b8);
  to.box(f.x + f.face * 13, f.y - 30, 3, 16, PAINT.steel);
  // a sock drives, of course, and looks where it is going now and then
  to.box(f.x - 9, f.y - 38, 14, 23, PAINT.ink);
  to.box(f.x - 8, f.y - 37, 12, 21, PAINT.cream);
  to.box(f.x - 8, f.y - 34, 12, 3, PAINT.red);
  to.box(f.x - 1, f.y - 29, 2, 3, PAINT.ink);
  to.box(f.x + 2, f.y - 29, 2, 3, PAINT.ink);
}

function string(to: Flat, f: Foe, t: number, white: boolean): void {
  for (let i = 0; i < 8; i++)
    to.box(f.x - 5 + Math.sin(t * 0.1 + i * 0.7) * 3, f.y - 70 + i * 9, 10 - i * 0.4, 10, white ? 0xffffff : i % 2 ? 0xffc145 : 0xffe27a);
  to.disc(f.x + Math.sin(t * 0.1) * 3, f.y - 70, 8, white ? 0xffffff : 0xffe27a);
}

/** A slice of fish cake: white, with a pink curl. */
function cake(to: Flat, x: number, y: number): void {
  to.disc(x, y - 5, 5, PAINT.ink);
  to.disc(x, y - 5, 4, 0xffffff);
  to.box(x - 2, y - 7, 4, 1, PAINT.pink);
  to.box(x + 1, y - 6, 1, 3, PAINT.pink);
  to.box(x - 2, y - 4, 3, 1, PAINT.pink);
  to.box(x - 2, y - 5, 1, 1, PAINT.pink);
}
