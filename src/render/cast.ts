import { blastSize } from '../sim/ink';
import { BRIGHT } from '../sim/shots';
import { ACT, FOE, FREE, HERO, MODE, PHASE, PICKUP, SHOT, ZONE, type Foe, type Hero, type Zone } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { calmAt, campAt } from '../sim/zones';
import { frameAt, frameOver, type Clip } from './clips';
import { campMarks, campRings, SLOW_TINT } from './marks';
import { CHARGE_SHOWS, heroFrame } from './pose';
import { behindSigns, inFrontSigns } from './signs';
import type { Sheet, Stage } from './sheet';

export const HERO_SHEETS = ['jarl', 'spider', 'ink', 'coach'] as const;
const FOE_SHEETS = ['dummy', 'sock', 'cologne', 'cheese', 'half'] as const;
const ZONE_SHEETS = ['scent', 'camp', 'wall', 'table', 'plat', 'car', 'crane', 'tiger', 'petals'] as const;
/** Things that go in front of everybody: a table hides knees, a car door hides more. */
const FRONT: readonly number[] = [ZONE.table, ZONE.car, ZONE.petals];
const SHOTS = ['', 'card', 'ball'] as const;

/** Draws everyone from the sim's state alone. Back to front: scenery props, foes, heroes, shots. */
export class Cast {
  reduceFlash = false;

  constructor(private readonly sheets: Record<string, Sheet>) {}

  draw(stage: Stage, w: World, camera: number, lift: number): void {
    const put = (name: string, frame: number, x: number, y: number, more: Parameters<Put>[4] = {}) => {
      const sheet = this.sheets[name];
      if (sheet) stage.draw({ sheet, frame, x: x - camera, y: y - lift, ...more });
    };
    const clip = (sheet: string, name: string): Clip => this.sheets[sheet]?.info.clips[name] ?? { frames: [0], holds: [1] };
    const time = w.run.tick;
    for (const z of w.zones) if (!FRONT.includes(z.kind)) this.zone(z, w, put, clip);
    campRings(w, put);
    for (const p of w.pickups) {
      if (p.t < 0 || p.kind === PICKUP.swirl) continue;
      const fading = p.life - p.t < 120 && p.t % 8 < 4;
      if (fading) continue;
      const bob = p.kind === PICKUP.topping ? Math.sin(p.t * 0.07 + p.sub) * 3 : 0;
      put('items', frameAt(clip('items', `${p.kind === PICKUP.topping ? 'topping' : 'food'}${p.sub}`), p.t), p.x, p.y + bob);
    }
    behindSigns(w, put, clip);
    for (const f of w.foes) if (f.kind < FOE.lever) this.foe(f, w, put, clip);
    for (const { h, back, friend } of lineUp(w)) {
      const own = HERO_SHEETS[h.kind] ?? 'jarl';
      const name = h.act === ACT.signature ? `${own}sign` : big(h) ? 'jarlgod' : own;
      const sheet = this.sheets[name];
      if (!h.on || !sheet) continue;
      const over = w.run.phase === PHASE.over;
      const blink = h.safe > 0 && h.boostT > 14 && h.act !== ACT.hurt && !untouched(h) && !over && time % 6 < 2;
      const flash = h.hurtT > 10 && !this.reduceFlash;
      if (!blink || flash)
        put(name, heroFrame(w, h, sheet.info), h.x, h.y - back, { face: facing(w, h), flash, tint: friend ? FRIEND_TINT : undefined });
      if (h.charge > CHARGE_SHOWS)
        put('blast', frameAt(clip('blast', `glow${blastSize(w, h.charge)}`), time), h.x + h.face * 21, h.y - (h.crouch ? 13 : 22), {
          face: h.face,
        });
      // his ball waits at his feet
      if (h.kind === HERO.spider && h.ammo && h.act === ACT.free && h.grounded && !friend)
        put('fx', frameAt(clip('fx', 'ball'), Math.floor(h.x * 0.6)), h.x + h.face * 13, h.y - 5 - back);
      if (h.act === ACT.down) this.stars(put, clip, h.x, h.y - 48, time);
      if (h.shieldT > 0 && (h.shieldT > 60 || time % 8 < 4)) put('burst', frameAt(clip('burst', 'bubble'), time), h.x, h.y - 25);
      else if (h.eggReady)
        put('fx', frameAt(clip('fx', 'dizzy'), time), h.x + Math.cos(time * 0.08) * 22, h.y - 28 + Math.sin(time * 0.08) * 8);
    }
    for (const z of w.zones) {
      if (z.kind === ZONE.table) put('table', frameAt(clip('table', `seats${z.hp}`), z.t), z.x, z.y);
      else if (FRONT.includes(z.kind)) this.zone(z, w, put, clip);
    }
    inFrontSigns(w, put, clip);
    campMarks(w, put, (sheet, name, t) => frameAt(clip(sheet, name), t));
    for (const s of w.shots) {
      if (s.kind === SHOT.blast) {
        put('blast', frameAt(clip('blast', `size${s.look}`), s.t), s.x, s.y, { face: Math.sign(s.vx) || 1, alpha: shotAlpha(w, s.owner) });
        continue;
      }
      const name = s.kind === SHOT.card && s.look === BRIGHT ? 'gold20' : (SHOTS[s.kind] ?? 'card');
      put('fx', frameAt(clip('fx', name), s.t * 2), s.x, s.y, { alpha: shotAlpha(w, s.owner) });
    }
  }

  private zone(z: Zone, w: World, put: Put, clip: ClipOf): void {
    // flat shapes, see blocks/
    if (z.kind === ZONE.plat || z.kind >= ZONE.solid) return;
    const name = ZONE_SHEETS[z.kind] ?? 'wall';
    if (z.kind === ZONE.wall) return put(name, this.wall(z, w, clip), z.x, z.y);
    if (z.kind === ZONE.car) return put(name, frameAt(clip(name, 'loop'), z.t), z.x, z.y, { face: z.hp });
    if (z.kind >= ZONE.crane) return this.living(name, z, put, clip);
    if (z.life - z.t < 50 && z.t % 6 < 3) return;
    put(name, z.t < 20 && z.kind === ZONE.scent ? frameOver(clip(name, 'open'), z.t, 20) : frameAt(clip(name, 'loop'), z.t), z.x, z.y);
  }

  /** INK's tattoos: up off the skin, about their business, and gone in petals. */
  private living(name: string, z: Zone, put: Put, clip: ClipOf): void {
    if (z.life - z.t < 40 && z.t % 6 < 3) return;
    const frame = z.t < 20 ? frameOver(clip(name, 'open'), z.t, 20) : frameAt(clip(name, z.h > 0 ? 'strike' : 'loop'), z.t);
    put(name, frame, z.x, z.y, { face: z.hp });
  }

  /** Built row by row, then cracked by what is left of its health. */
  private wall(z: Zone, w: World, clip: ClipOf): number {
    const { printMs, health } = w.tune.wall;
    if (z.t < steps(printMs)) return frameOver(clip('wall', 'print'), z.t, steps(printMs));
    const worn = Math.min(3, Math.floor((1 - z.hp / health) * 4));
    return clip('wall', worn > 0 ? `crack${worn}` : 'loop').frames[0] ?? 0;
  }

  private foe(f: Foe, w: World, put: Put, clip: ClipOf): void {
    const name = FOE_SHEETS[f.kind] ?? 'sock';
    // a dying foe flickers out while it flies
    if (f.mode === MODE.dying && f.t > 6 && f.t % 4 < 2) return;
    const frame = foeFrame(f, w, (c) => clip(name, c));
    const shiver = f.freeze > 0 ? (f.freeze % 2 ? 1 : -1) : 0;
    put(name, frame, f.x + shiver, f.y, {
      face: f.face,
      flash: f.flash > 0 && !this.reduceFlash,
      tint: calmAt(w, f.x, f.y) < 1 ? SLOW_TINT : undefined,
    });
    const top = f.y - (this.sheets[name]?.info.footY ?? 30);
    if (f.mode === MODE.warn || f.mode === MODE.warnSlam) put('fx', frameAt(clip('fx', 'warn'), f.t), f.x, top - 8);
    else if (f.mode === MODE.dazed || (f.stun > 24 && f.kind !== FOE.dummy)) this.stars(put, clip, f.x, top, f.t);
    if (f.mark > 0) put('fx', frameAt(clip('fx', 'mark'), f.mark), f.x, f.y - 16);
  }

  private stars(put: Put, clip: ClipOf, x: number, y: number, t: number): void {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.09 + (i * Math.PI * 2) / 3;
      put('fx', frameAt(clip('fx', 'dizzy'), t + i * 7), x + Math.cos(a) * 15, y + Math.sin(a) * 4);
    }
  }
}

/** Friends stand a step behind and a shade darker. Whoever plays at this screen is in front, at full brightness. */
const FRIEND_TINT = 0xd0c8e4;
const FRIEND_SHOT = 0.4;
const BACK = [-2, 3, 6, 1] as const;

const plays = (w: World, i: number): boolean => ((w.run.people || 1) >> i) % 2 === 1;
const shotAlpha = (w: World, owner: number): number => (plays(w, owner) ? 1 : FRIEND_SHOT);

/** Heroes from back to front, each on his own strip of the lane, so four of them never become one blob. */
function lineUp(w: World): { h: Hero; back: number; friend: boolean }[] {
  const many = w.crew > 1;
  return w.heroes.map((h, i) => ({ h, back: many ? (BACK[i] ?? 0) : 0, friend: many && !plays(w, i) })).sort((a, b) => b.back - a.back);
}

/** The thunder god has a sheet of his own, for every act that fits it. */
const big = (h: Hero): boolean =>
  h.godT > 0 && h.act !== ACT.feast && h.act !== ACT.emote && h.act !== ACT.ride && !(h.godT < 40 && h.godT % 8 < 4);

/** Safe because of a move, not because he was just hit: no blinking, or he vanishes in the middle of it. */
const untouched = (h: Hero): boolean =>
  h.act === ACT.ride || h.act === ACT.signature || (h.airMove === FREE.dash && h.airT < 24) || h.kind === HERO.coach;

/** Guests at the camp turn toward its table. */
function facing(w: World, h: Hero): number {
  const camp = h.crouch && !h.shootT && h.act === ACT.free ? campAt(w, h) : undefined;
  return camp ? Math.sign(camp.x - h.x) || h.face : h.face;
}

export type Put = (
  name: string,
  frame: number,
  x: number,
  y: number,
  more?: { face?: number; flash?: boolean; tint?: number; alpha?: number },
) => void;
export type ClipOf = (sheet: string, name: string) => Clip;

function foeFrame(f: Foe, w: World, clip: (name: string) => Clip): number {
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
      if (f.mode === MODE.warn) return frameOver(clip('warn'), f.t, steps(t.cologne.warnMs));
      if (f.mode === MODE.act) return frameOver(clip('spray'), f.t, 26);
      if (f.mode === MODE.thrown || f.mode === MODE.stunned || f.mode === MODE.dying) return frameOver(clip('hurt'), f.t, 16);
      return Math.abs(f.vx) > 0.2 ? frameAt(clip('walk'), f.t) : frameAt(clip('idle'), w.run.tick);
    }
    default: {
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
  }
}
