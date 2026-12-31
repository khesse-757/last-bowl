import { ARM, armUp, LUNGE, WRECKED } from '../sim/scenes/escape';
import { BOARD, HOLDS } from '../sim/scenes/escapeParts';
import { LOOKS, ROOF, ROOF_AT } from '../sim/scenes/escapeMap';
import { RATTLE } from '../sim/scenes/doors';
import { faceAt } from '../sim/scenes/chase';
import { FOE, ZONE, type Zone } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';
import { board } from './furniture';
import { villain } from './villain';

/** Behind everybody: windows, things that swing, ledges that are about to go, crates in the way. */
export function climbSet(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.tick;
  for (const z of w.zones) {
    if (z.kind === ZONE.door) window(z, t, put, clip);
    else if (z.kind === ZONE.plat && z.w > 0) hanging(z, t, put, clip);
    else if (z.kind === ZONE.spring && z.owner === 1) board(put, clip, 'line', z.x - z.w / 2, z.y, z.w);
  }
  for (const f of w.foes) {
    if (f.kind !== FOE.crate || f.tag >= 10 || (f.hp <= 0 && f.t % 4 < 2)) continue;
    const worn = 1 - f.hp / f.max;
    const gold = f.tag < 10;
    const name = worn > 0.6 ? 'crack2' : worn > 0.25 ? 'crack1' : gold ? 'gold' : 'whole';
    const glint = gold ? (t % 40 < 20 ? 0xffe27a : 0xfff8c8) : (t + f.id * 30) % 130 < 14 ? 0xfff3b8 : undefined;
    put('crate', clip('crate', name).frames[0] ?? 0, f.x, f.y, { flash: f.flash > 0, rim: glint });
  }
  if (w.run.part === 3 && w.run.c === 2) wayOut(w, put, clip);
}

/** The smoke clears, a sign flickers on, and the pilot waves. That is the way out. */
function wayOut(w: World, put: Put, clip: ClipOf): void {
  const t = w.run.partT - WRECKED;
  const x = ROOF_AT.x + ROOF_AT.w;
  const lit = t > 60 || (t > 30 && t % 9 < 4);
  put('neon', frameAt(clip('neon', lit ? 'on' : 'off'), w.run.tick), x - 96, ROOF + 2);
  put('wreck', frameAt(clip('wreck', t > 50 ? 'clear' : 'loop'), w.run.tick), x - 16, ROOF + 2);
}

function window(z: Zone, t: number, put: Put, clip: ClipOf): void {
  const slaps = LOOKS[z.owner] === 'shutter';
  const open = slaps ? z.h >= RATTLE && z.h < RATTLE + 42 : z.h >= RATTLE;
  const name = open ? 'open' : z.h > 0 && z.h < RATTLE ? 'peek' : 'shut';
  // red around the ones that hit you, for as long as they mean it
  const rim = slaps && name === 'peek' ? (t % 10 < 5 ? 0xff2a3c : 0xff8a6a) : undefined;
  put('doors', frameAt(clip('doors', `${slaps ? 'shutter' : 'flat'}-${name}`), t), z.x, z.y, { rim });
}

function hanging(z: Zone, t: number, put: Put, clip: ClipOf): void {
  if (z.owner === BOARD.sign) return put('sign', frameAt(clip('sign', 'loop'), t), z.x, z.y);
  if (z.owner === BOARD.washers) return put('washers', frameAt(clip('washers', 'loop'), t), z.x, z.y);
  if (z.owner !== BOARD.crumble) return;
  // it shakes harder until it goes
  const shake = z.hp ? Math.round(Math.sin(z.hp * 1.9) * (1 + (z.hp / HOLDS) * 1.6)) : 0;
  board(put, clip, 'crumble', z.x - z.w / 2 + shake, z.y, z.w);
}

/** How close it is to the lowest of them, 0 to 1. The edges of the picture go green with it. */
export function closeness(w: World): number {
  if (w.room.scene !== 3 || w.run.part > 2) return 0;
  const gap = Math.min(999, ...w.heroes.filter((h) => h.on).map((h) => w.run.a - h.y));
  return Math.max(0, Math.min(1, (120 - gap) / 100));
}

/** Drops fly off anybody it is close to. */
function sweat(w: World, put: Put, clip: ClipOf): void {
  for (const h of w.heroes) {
    const gap = w.run.a - h.y;
    if (!h.on || gap > 90 || gap < 0 || w.run.part > 2) continue;
    for (const s of [-1, 1]) {
      const t = (w.run.tick + (s > 0 ? 9 : 0)) % 18;
      put('fx', clip('fx', 'spark').frames[0] ?? 0, h.x + s * (12 + t * 0.8), h.y - 46 - t + t * t * 0.08, { tint: 0x9be8ff });
    }
  }
}

/** In front of everybody: bubbles, and the thing that is coming up. */
export function climbFront(w: World, put: Put, clip: ClipOf, left: number, width: number, bottom: number): void {
  const t = w.run.tick;
  for (const z of w.zones) if (z.kind === ZONE.bubble) put('bubble', frameAt(clip('bubble', 'loop'), z.t), z.x, z.y + 6);
  sweat(w, put, clip);
  const { a, c, d } = w.run;
  // just out of the picture, its breath still comes up, thicker the closer it is
  if (a > bottom - 4 && w.run.part < 3)
    for (let i = 0; i < 9; i++) {
      const up = (t * 0.9 + i * 23) % 64;
      const puff = frameAt(clip('fx', 'dust'), i * 7 + Math.floor(up / 4));
      put('fx', puff, left + ((i * 97 + 31) % width) + Math.sin(t * 0.05 + i) * 9, bottom + 4 - up, {
        tint: 0xb7c94a,
        alpha: Math.max(0.15, 0.8 - up / 80),
      });
    }
  if (a > bottom + 140) return;
  const reach = armUp(w);
  const boils = w.run.part < 3 && c >= LUNGE.rest && c < LUNGE.rest + LUNGE.warn;
  if (boils) {
    // it boils there first, and a red ring says how wide
    for (let i = 0; i < 5; i++)
      put('fx', frameAt(clip('fx', 'dust'), t + i * 6), d - 18 + i * 9, a - 6 - ((t * 2 + i * 9) % 26), { tint: 0xd9e85c });
    put('target', clip('target', 'close').frames[Math.min(4, Math.floor(((c - LUNGE.rest) / LUNGE.warn) * 5))] ?? 0, d, a - 2);
    put('stinkarm', frameAt(clip('stinkarm', 'reach'), t), d, a + 4, { rim: t % 10 < 5 ? 0xff2a3c : 0xff8a6a });
  }
  if (reach > 2)
    put('stinkarm', frameAt(clip('stinkarm', 'reach'), t), d, a + 16 - reach * (ARM / (ARM + 6)), {
      rim: t % 10 < 5 ? 0xff2a3c : 0xff8a6a,
    });
  // the closer it is, the wider awake
  const near = Math.min(...w.heroes.filter((h) => h.on).map((h) => a - h.y));
  if (w.run.part < 3 || w.run.c < 2)
    put('stinkface', frameAt(clip('stinkface', near < 80 || reach ? 'roar' : 'calm'), t), faceAt(w).x, faceAt(w).y);
  if (w.run.part < 3) villain(w, put, clip);
  for (let x = Math.floor(left / 32) * 32; x < left + width + 32; x += 32) {
    put('goo', frameAt(clip('goo', 'edge'), t), x, a + 6);
    for (let y = a + 24; y < bottom + 32; y += 32)
      if (y > bottom - 420) put('goofill', frameAt(clip('goofill', 'loop'), t), x, y, { alpha: y < a + 60 ? 0.8 : 1 });
  }
}
