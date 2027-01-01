import { answers, NEED, placeOf } from '../sim/answers';
import { FOE_SIZE } from '../sim/body';
import { isBoss } from '../sim/combat';
import { LOOK } from '../sim/scenes/blue/plan';
import { isShut } from '../sim/scenes/blue/eyes';
import { STEP } from '../sim/scenes/finale';
import { FOE, MODE, type Foe, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** The pictures of NEED, in its order. */
const SIGNS = ['', 'beam', 'gas', 'lock', 'stars', 'fists', 'string', 'bell', 'back'] as const;
/** How long a picture and a bar stay, in steps. */
const SHOWS = 84;
const BAR = 150;
/** Alive ones get plasters. Everything else cracks. */
const ALIVE: readonly number[] = [FOE.coo, FOE.hog, FOE.champ];

interface Sign {
  id: number;
  need: number;
  t: number;
  /** It does nothing at all. Otherwise it only could be better. */
  nope: boolean;
}

/** How much is left of it, 0 to 1. An eye has no health of its own: it shows how close it is to popping open. */
export function leftOf(w: World, f: Foe): number {
  if (f.kind === FOE.eye) return isShut(f) && w.run.part !== STEP.stand ? 1 - f.bounces / LOOK.lids : 1;
  return Math.max(0, Math.min(1, f.hp / f.max));
}
/** 0 for a whole one, then four stages. */
export const wornOf = (w: World, f: Foe): number => Math.max(0, Math.min(4, Math.ceil((1 - leftOf(w, f)) * 4 - 0.02)));

/** What a hit on something big did, right where it happened. It only listens, and keeps no secrets a snapshot would need. */
export class Answers {
  private signs: Sign[] = [];
  private readonly bars = new Map<number, number>();

  clear(): void {
    this.signs = [];
    this.bars.clear();
  }

  on(e: SimEvent, w: World): void {
    if (e.type !== 'works' && e.type !== 'barely' && e.type !== 'nope') return;
    const f = w.foes.find((o) => answers(o) && o.x === e.x && o.y - 24 === e.y) ?? nearest(w, e.x, e.y + 24);
    if (!f) return;
    if (e.type !== 'nope') this.bars.set(f.id, BAR);
    const mine = e.who < 0 || ((w.run.people || 1) >> e.who) & 1;
    if (!mine) return;
    // what works needs no advice
    if (e.type === 'works') this.signs = this.signs.filter((s) => s.id !== f.id);
    else if (e.n !== NEED.nothing) {
      const old = this.signs.find((s) => s.id === f.id);
      if (old) Object.assign(old, { need: e.n, t: Math.min(old.t, 12), nope: e.type === 'nope' });
      else this.signs.push({ id: f.id, need: e.n, t: 0, nope: e.type === 'nope' });
    }
  }

  step(): void {
    for (const s of this.signs) s.t++;
    this.signs = this.signs.filter((s) => s.t < SHOWS);
    for (const [id, t] of this.bars) {
      if (t > 1) this.bars.set(id, t - 1);
      else this.bars.delete(id);
    }
  }

  /** Cracks, plasters and the pictures. */
  sprites(w: World, put: Put, clip: ClipOf): void {
    for (const f of w.foes) {
      if (!answers(f) || f.mode === MODE.dying || (f.kind === FOE.eye && w.run.part === STEP.stand)) continue;
      const worn = wornOf(w, f);
      if (!worn || (f.kind === FOE.eye && !isShut(f))) continue;
      const { high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
      const sheet = ALIVE.includes(f.kind) ? 'plasters' : 'cracks';
      put(sheet, clip(sheet, `c${worn - 1}`).frames[0] ?? 0, f.x, f.y - high * 0.5, { face: f.face < 0 ? -1 : 1 });
    }
    for (const s of this.signs) {
      const f = w.foes.find((o) => o.id === s.id);
      if (!f || f.mode === MODE.dying || (s.t > SHOWS - 16 && s.t % 6 < 3)) continue;
      const [x, y] = this.place(f);
      put('needs', frameAt(clip('needs', SIGNS[s.need] ?? 'stars'), s.t), x, y - Math.min(6, s.t));
    }
  }

  /** Bars, and dots that run to whatever would help. */
  marks(to: Flat, w: World): void {
    for (const f of w.foes) {
      if (!answers(f) || f.mode === MODE.dying) continue;
      const left = leftOf(w, f);
      const shows = this.bars.has(f.id) || (!isBoss(f) && f.kind !== FOE.eye && left < 1);
      if (!shows || (f.kind === FOE.eye && !isShut(f))) continue;
      const { half } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
      const wide = Math.min(44, half * 2);
      const [x, y] = [Math.round(f.x - wide / 2), Math.round(barAt(f))];
      to.box(x - 1, y - 1, wide + 2, 6, 0x120a20);
      to.box(x, y, wide, 4, 0x4a3570);
      to.box(x, y, Math.ceil(wide * left), 4, f.flash > 0 ? 0xffffff : left > 0.35 ? 0xffc145 : 0xff5f6b);
    }
    for (const s of this.signs) {
      const f = w.foes.find((o) => o.id === s.id);
      const at = f && placeOf(w, f, s.need);
      if (!f || !at || f.mode === MODE.dying) continue;
      const [x, y] = this.place(f);
      const [dx, dy] = [at.x - x, at.y - (y - 18)];
      const far = Math.hypot(dx, dy) || 1;
      if (far < 30) continue;
      // a row of dots on the move, and the last one is a big one
      for (let d = 20 + ((s.t * 1.5) % 14); d < far - 12; d += 14) dot(to, x + (dx * d) / far, y - 18 + (dy * d) / far, 3);
      const end = far - 8 + Math.sin(s.t * 0.25) * 3;
      dot(to, x + (dx * end) / far, y - 18 + (dy * end) / far, 7);
    }
  }

  private place(f: Foe): [number, number] {
    const { high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    return [f.x, f.y - high - 10];
  }
}

const dot = (to: Flat, x: number, y: number, size: number): void => {
  to.box(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2, 0x120a20);
  to.box(x - size / 2, y - size / 2, size, size, 0xffe27a);
};
/** Under things that hang, over things that stand. */
const barAt = (f: Foe): number =>
  f.kind === FOE.gun || f.kind === FOE.clamp || f.kind === FOE.eye ? f.y + 5 : f.y - (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high - 8;

function nearest(w: World, x: number, y: number): Foe | undefined {
  const d = (f: Foe) => Math.hypot(f.x - x, f.y - y);
  return w.foes.filter((f) => answers(f) && d(f) < 90).sort((a, b) => d(a) - d(b))[0];
}
