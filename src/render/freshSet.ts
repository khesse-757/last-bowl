import { BLAST, medalOf, wild, WIDE } from '../sim/scenes/fresh';
import { FOE, MODE, type Foe } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

const SKIN = { dark: 0x3c4a16, body: 0x8fa032, light: 0xb7c94a, top: 0xe3ef7a, ink: 0x1a140a } as const;

/** A lump of stink with a face. It looks at whoever is close, and the small ones are the angry ones. */
function stinker(to: Flat, w: World, f: Foe): void {
  const r = WIDE[f.tag] ?? 13;
  const t = w.run.tick + f.id * 13;
  const lumps = f.tag + 4;
  const at = (n: number): [number, number, number] => {
    const a = (n / lumps) * Math.PI * 2 + t * 0.012;
    return [f.x + Math.cos(a) * r * 0.52, f.y + Math.sin(a) * r * 0.46, r * 0.56 + Math.sin(t * 0.07 + n * 2) * 1.2];
  };
  for (let n = 0; n < lumps; n++) {
    const [x, y, size] = at(n);
    to.disc(x, y, size + 2, SKIN.dark);
  }
  for (let n = 0; n < lumps; n++) {
    const [x, y, size] = at(n);
    to.disc(x, y, size, SKIN.body);
  }
  to.disc(f.x - r * 0.12, f.y - r * 0.2, r * 0.62, SKIN.light);
  to.disc(f.x - r * 0.3, f.y - r * 0.48, r * 0.24, SKIN.top);
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  const look = h ? Math.sign(h.x - f.x) : 0;
  const eye = Math.max(2, Math.round(r * 0.17));
  const blink = t % 170 < 6;
  for (const s of [-1, 1]) {
    const x = f.x + s * r * 0.32;
    const y = f.y - r * 0.06;
    if (blink) {
      to.box(x - eye, y, eye * 2, 2, SKIN.ink);
      continue;
    }
    to.disc(x, y, eye + 1, SKIN.ink);
    to.disc(x, y, eye, 0xfff6d8);
    to.box(x - 1 + look * (eye - 1), y - 1, Math.max(2, eye - 1), Math.max(2, eye), SKIN.ink);
    // a frown, one pixel step at a time
    for (let n = 0; n < eye + 2; n++) to.box(x + s * (n - 1) - 1, y - eye - 2 - Math.round(n * 0.6), 2, 2, SKIN.ink);
  }
  const wide = Math.round(r * 0.34);
  to.box(f.x - wide, f.y + r * 0.34, wide * 2, 3, SKIN.ink);
  to.box(f.x - wide + 2, f.y + r * 0.34, 3, 2, 0xfff6d8);
}

export function freshBack(to: Flat, w: World): void {
  for (const f of w.foes) if (f.kind === FOE.crate && f.mode !== MODE.dying) stinker(to, w, f);
}

/** How much is left in him, right beside him, because that is where everybody looks. */
export function freshFront(to: Flat, w: World): void {
  if (w.run.part) return;
  for (const h of w.heroes) {
    if (!h.on) continue;
    const [x, y] = [h.x - 19, h.y - 62];
    const free = wild(w, h);
    const share = h.gas / 100;
    const low = !free && share < 0.25;
    const color = free ? (w.run.tick % 8 < 4 ? 0x5be3d8 : 0xffffff) : low ? (w.run.tick % 12 < 6 ? 0xff5f6b : 0xffd34d) : 0x8affb0;
    to.box(x - 2, y - 2, 42, 9, 0x120a20);
    to.box(x, y, 38, 5, 0x3a2a58);
    to.box(x, y, 38 * share, 5, color);
    to.box(x, y, 38 * share, 1, 0xffffff, 0.7);
    // from here on there is enough for everything at once
    to.box(x + 38 * (BLAST.from / 100), y, 1, 5, 0x120a20);
  }
}

/** At the end the medal, which drops in from above. */
export function freshSet(w: World, put: Put, clip: ClipOf): void {
  const { part, partT, d, tick } = w.run;
  const won = ['', 'bronze', 'silver', 'gold'][medalOf(d)];
  if (!part || !won || partT < 24) return;
  const u = Math.min(1, (partT - 24) / 16);
  put(
    'medal',
    frameAt(clip('medal', won), tick),
    320,
    190 - (1 - u) * (1 - u) * 240 - (u === 1 ? Math.abs(Math.sin((partT - 40) * 0.25)) * Math.max(0, 14 - (partT - 40) * 0.4) : 0),
  );
}
