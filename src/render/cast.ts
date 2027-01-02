import { Answers } from './answers';
import { onRoad } from '../sim/openRoad';
import { saddleOf } from './road';
import { sockRim, sockTint } from './stormSet';
import { theTeacher } from './schoolSet';
import { rushSet } from './rushSet';
import { FRESH, RUSH, SCHOOL } from '../sim/scenes/rooms';
import { freshSet } from './freshSet';
import { boards, street } from './furniture';
import { boothSet, boothStink, gear, kitchenSet } from './scenery';
import { mustdo } from './mustdo';
import { flyers, photos, sharedTable, stoopEmber, tales, trail } from './storyBits';
import { LAST_BOWL } from '../sim/scenes/booth';
import { washerSigns } from './washRoom';
import { villain } from './villain';
import { COVER } from '../sim/scenes/booth';
import { climbFront, climbSet } from './climbSet';
import { foeFrame } from './foeFrames';
import { blockFront, blockSet } from './blockSet';
import { turned } from './blue/ways';
import { movesIn } from './blue/moves';
import { peeks } from './menuSet';
import { finaleFront, finaleSet } from './finaleSet';
import { STEP } from '../sim/scenes/finale';
import { roofFront, roofSet } from './roofSet';
import { convoyFront, convoySet } from './convoySet';
import { drawMissiles } from './missiles';
import { ballFrame, ballOn } from './ball';
import { ballGlow, glowRim, puntTrail } from './puntView';
import { goesOut } from '../sim/ball';
import { blastSize } from '../sim/ink';
import { BRIGHT } from '../sim/shots';
import { ACT, FOE, FREE, HERO, MODE, PHASE, PICKUP, SHOT, ZONE, type Foe, type Hero, type Zone } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { SHOVE } from '../sim/breakout';
import { isBoss } from '../sim/combat';
import { FOE_SIZE } from '../sim/body';
import { pps } from '../sim/tuning';
import { showsWay } from '../sim/enemies/rat';
import { MOOD, moodOf } from '../sim/danger';
import { calmAt, campAt } from '../sim/zones';
import { frameAt, frameOver, type Clip } from './clips';
import { campMarks, campRings, SLOW_TINT } from './marks';
import { CHARGE_SHOWS, heroFrame } from './pose';
import { behindSigns, inFrontSigns } from './signs';
import type { Easel, Sheet } from './sheet';

export const HERO_SHEETS = ['jarl', 'spider', 'ink', 'coach'] as const;
const FOE_SHEETS = [
  'dummy',
  'sock',
  'cologne',
  'cheese',
  'half',
  'bug',
  'raccoon',
  'rat',
  'duster',
  'can',
  'flies',
  'washer',
  'crop',
  'hog',
  'champ',
  'porta',
  'dog',
  'coo',
  'mooneye',
] as const;
/** The same wheel, with the Stink inside. */
const WEARS: Readonly<Record<number, string>> = { [FOE.cheese]: 'bigcheese', [FOE.halfCheese]: 'bighalf' };
const ZONE_SHEETS = ['scent', 'camp', 'wall', 'table', 'plat', 'car', 'crane', 'tiger', 'petals'] as const;
/** Things that go in front of everybody: a table hides knees, a car door hides more. */
const FRONT: readonly number[] = [ZONE.table, ZONE.car, ZONE.petals];
const SHOTS = ['', 'card', 'ball'] as const;

/** Draws everyone from the sim's state alone. Back to front: scenery props, foes, heroes, shots. */
export class Cast {
  reduceFlash = false;
  /** What the last hits did. */
  readonly answers = new Answers();
  /** While the crew travels it is drawn somewhere else. */
  empty = false;
  /** How much of the world is on screen. */
  width = 480;

  constructor(private readonly sheets: Record<string, Sheet>) {}

  /** Behind the houses, on a stage of its own. It moves with the backdrop, so it has no lift. */
  far(stage: Easel, w: World, camera: number): void {
    const put: Put = (name, frame, x, y, more = {}) => {
      const sheet = this.sheets[name];
      if (sheet) stage.draw({ sheet, frame, x: x - camera, y, ...more });
    };
    const clip: ClipOf = (sheet, name) => this.sheets[sheet]?.info.clips[name] ?? { frames: [0], holds: [1] };
    movesIn(w, put, clip);
    peeks(w, put, clip);
  }

  draw(stage: Easel, w: World, camera: number, lift: number): void {
    const put: Put = (name, frame, x, y, more = {}, back = false) => {
      const sheet = this.sheets[name];
      if (sheet) stage.draw({ sheet, frame, x: x - camera, y: y - lift, ...more }, !back);
    };
    const clip = (sheet: string, name: string): Clip => this.sheets[sheet]?.info.clips[name] ?? { frames: [0], holds: [1] };
    const time = w.run.tick;
    if (w.room.name === 'street') street(w, put, clip);
    if (w.room.scene === 1) photos(put, clip);
    flyers(w, put, clip);
    if (w.room.scene === 1) boothSet(w, put, clip);
    if (w.room.scene === 2) kitchenSet(w, put, clip);
    if (w.room.scene === 3) climbSet(w, put, clip);
    if (w.room.scene === 4) roofSet(w, put, clip);
    if (w.room.scene === 5) convoySet(w, put, clip);
    if (w.room.scene === 6) blockSet(w, put, clip);
    if (w.room.scene === 7) stoopEmber(w, put, clip);
    if (w.room.scene === 8) {
      const turn = (by: number): void => void (stage.turn = { by, x: this.width / 2, y: 135 });
      turn(turned(w));
      finaleSet(w, put, clip, camera, this.width, lift, turn);
      turn(0);
    }
    if (w.room.scene === FRESH) freshSet(w, put, clip);
    if (w.room.scene === RUSH) rushSet(w, put, clip);
    if (w.room.scene === SCHOOL) theTeacher(w, put, clip);
    // on the climb it is in front, inside the big face
    if (!this.empty && (w.room.scene !== 3 || w.run.part > 2)) villain(w, put, clip);
    boards(w, put, clip);
    trail(w, put, clip);
    mustdo(w, put, clip);
    gear(w, put, clip);
    if (w.room.scene === 1) boothStink(w, put, clip, camera, this.width);
    for (const z of w.zones) if (!FRONT.includes(z.kind)) this.zone(z, w, put, clip);
    campRings(w, put);
    for (const p of w.pickups) {
      if (p.t < 0) continue;
      if (p.kind === PICKUP.cake) {
        // they hop one after the other, so a row of them is a wave
        put('cake', frameAt(clip('cake', 'hop'), time + 9999 - Math.round(p.x * 0.5)), p.x, p.y + 6);
        continue;
      }
      const fading = p.life - p.t < 120 && p.t % 8 < 4;
      if (fading) continue;
      const bob = p.kind === PICKUP.topping ? Math.sin(p.t * 0.07 + p.sub) * 3 : 0;
      put('items', frameAt(clip('items', `${p.kind === PICKUP.topping ? 'topping' : 'food'}${p.sub}`), p.t), p.x, p.y + bob);
    }
    washerSigns(w, put, clip);
    behindSigns(w, put, clip);
    for (const f of w.foes) if (f.kind < FOE.lever) this.foe(f, w, put, clip);
    for (const { h, back, friend } of lineUp(w)) {
      const name = this.nameOf(h);
      const sheet = this.sheets[name];
      if (!h.on || !sheet || this.empty) continue;
      const over = w.run.phase === PHASE.over;
      const blink = h.safe > 4 && h.boostT > 14 && h.act !== ACT.hurt && !untouched(h) && !over && time % 6 < 2;
      const flash = h.hurtT > 10 && !this.reduceFlash;
      const saddle = saddleOf(h);
      if (!blink || flash)
        put(name, heroFrame(w, h, sheet.info), h.x + saddle.x, h.y - back + saddle.y, {
          face: facing(w, h),
          flash,
          tint: friend ? FRIEND_TINT : undefined,
          rim: h.chili && h.act !== ACT.down ? warm(time) : undefined,
        });
      if (h.kind === HERO.ink && h.charge > CHARGE_SHOWS)
        put('blast', frameAt(clip('blast', `glow${blastSize(w, h.charge)}`), time), h.x + h.face * 21, h.y - (h.crouch ? 13 : 22), {
          face: h.face,
        });
      const ball = ballOn(w, h, sheet.info);
      if (ball) {
        const balls = clip('fx', 'ball').frames;
        const face = facing(w, h);
        const at = [h.x + face * ball.x, h.y - back + ball.y] as const;
        if (ball.glow) ballGlow(put, clip, ...at, ball.glow, time);
        put('fx', ballFrame(balls, ball.turn), ...at, {
          rim: ball.hot ? 0xff7a2f : ball.glow ? glowRim(ball.glow, time) : undefined,
          tint: friend ? FRIEND_TINT : undefined,
        });
      }
      if (h.act === ACT.down) this.stars(put, clip, h.x, h.y - 48, time);
      if (h.shieldT > 0 && (h.shieldT > 60 || time % 8 < 4)) put('burst', frameAt(clip('burst', 'bubble'), time), h.x, h.y - 25);
      powers(h, time, h.y - back, put, clip, sheet.info.hands?.[heroFrame(w, h, sheet.info)]);
    }
    for (const z of w.zones) {
      if (z.kind === ZONE.table && z.owner === LAST_BOWL) sharedTable(w, z, put, clip);
      else if (z.kind === ZONE.table) put('table', frameAt(clip('table', `seats${z.hp}`), z.t), z.x, z.y);
      else if (FRONT.includes(z.kind)) this.zone(z, w, put, clip);
    }
    inFrontSigns(w, put, clip);
    if (!this.empty) this.answers.sprites(w, put, clip);
    tales(w, put, clip, camera, this.width);
    campMarks(w, put, (sheet, name, t) => frameAt(clip(sheet, name), t));
    drawMissiles(w, put, clip);
    if (w.room.scene === 3) climbFront(w, put, clip, camera, this.width, lift + 270);
    if (w.room.scene === 5 && !this.empty) convoyFront(w, put, clip, camera, this.width);
    if (w.room.scene === 4) roofFront(w, put, clip);
    if (w.room.scene === 6) blockFront(w, put, clip);
    if (w.room.scene === 8 && !this.empty) finaleFront(w, put, clip, camera, this.width, lift + 270);
    for (const s of w.shots) {
      // chili on everything he throws, kicks or shoots
      if (w.heroes[s.owner]?.chili)
        put('marks', frameAt(clip('marks', 'flame'), time + s.id), s.x - s.vx, s.y + 4, { alpha: shotAlpha(w, s.owner) });
      if (s.kind === SHOT.blast) {
        put('blast', frameAt(clip('blast', `size${s.look}`), s.t), s.x, s.y, { face: Math.sign(s.vx) || 1, alpha: shotAlpha(w, s.owner) });
        continue;
      }
      if (s.kind === SHOT.ball && s.left && goesOut(s)) puntTrail(put, clip, s, time, shotAlpha(w, s.owner));
      const name = s.kind === SHOT.card && s.look === BRIGHT ? 'gold20' : (SHOTS[s.kind] ?? 'card');
      put('fx', frameAt(clip('fx', name), s.t * 2), s.x, s.y, { alpha: shotAlpha(w, s.owner) });
    }
  }

  /** The sheet he is on right now. */
  readonly nameOf = (h: Hero): string => {
    const own = HERO_SHEETS[h.kind] ?? 'jarl';
    return h.act === ACT.signature && !onRoad(h) ? `${own}sign` : big(h) ? 'jarlgod' : own;
  };

  private zone(z: Zone, w: World, put: Put, clip: ClipOf): void {
    if (z.kind === ZONE.quake) {
      const far = Math.min(z.w, z.t * pps(w.tune.sky.speed));
      for (const s of [-1, 1]) put('quake', frameAt(clip('quake', 'run'), z.t), z.x + s * far, z.y + 2, { face: s });
      return;
    }
    if (z.kind === ZONE.foam) {
      const name = z.t < 14 ? 'warn' : 'loop';
      if (z.life - z.t < 16 && z.t % 4 < 2) return;
      const share = Math.min(1, (z.t + 6) / 14);
      const n = Math.round((z.w / 28) * share);
      for (let i = 0; i < n; i++) put('foam', frameAt(clip('foam', name), z.t + i * 3), z.x - z.hp * (z.w / 2 - 14 - i * 28), z.y + 1);
      return;
    }
    // flat shapes, see blocks/
    if (z.kind === ZONE.plat || z.kind >= ZONE.solid) return;
    const name = ZONE_SHEETS[z.kind] ?? 'wall';
    if (z.kind === ZONE.wall && z.owner === COVER) return;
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

  /** When each boss last began to shine, by id. */
  private readonly shone = new Map<number, number>();
  /** Two steps bright, three steps less, and then a pause, however many people hit him. A crowd must not turn him into a lamp. */
  private silver(f: Foe, now: number): number {
    const t = now - (this.shone.get(f.id) ?? -99);
    if (t >= 0 && t < 5) return t < 2 ? 2 : 1;
    if (t >= 0 && t < 16) return 0;
    if (f.flash < 1) return 0;
    if (this.shone.size > 20) this.shone.clear();
    this.shone.set(f.id, now);
    return 2;
  }

  private foe(f: Foe, w: World, put: Put, clip: ClipOf): void {
    const last = w.room.scene === 8;
    // while it splits, and once it fills the sky, it is drawn in `finaleSet.ts`
    if (last && w.run.part === STEP.splits) return;
    const name = (last && WEARS[f.kind]) || (FOE_SHEETS[f.kind] ?? 'sock');
    // a dying foe flickers out while it flies
    if (f.mode === MODE.dying && f.t > 6 && f.t % 4 < 2 && !isBoss(f)) return;
    const frame = foeFrame(f, w, (c) => clip(name, c));
    const boss = isBoss(f);
    // he braces: everybody can see that something is coming
    const shiver = f.shove > 0 && f.shove < SHOVE.brace ? (f.shove % 4 < 2 ? 2 : -2) : f.freeze > 0 ? (f.freeze % 2 ? 1 : -1) : 0;
    put(name, frame, f.x + shiver, f.y, {
      face: f.face,
      // a white disc of that size hurts to look at, so the moon only blushes
      flash: f.flash > 0 && !this.reduceFlash && !boss,
      silver: boss && f.kind !== FOE.moon && !this.reduceFlash ? this.silver(f, w.run.tick) : 0,
      tint: f.kind === FOE.moon && f.flash > 0 ? 0xffb0c0 : calmAt(w, f.x, f.y) < 1 ? SLOW_TINT : sockTint(w, f.kind, f.tag),
      rim: sockRim(w, f.kind, f.tag, w.run.tick) ?? rimOf(f, w.run.tick),
    });
    if (f.burn > 0) for (const s of [-1, 1]) put('marks', frameAt(clip('marks', 'flame'), f.t + s * 9), f.x + s * 6, f.y - 2);
    const top = f.y - (this.sheets[name]?.info.footY ?? 30);
    if (f.mode === MODE.warn || f.mode === MODE.warnSlam) put('fx', frameAt(clip('fx', 'warn'), f.t), f.x, top - 8);
    else if (moodOf(f) === MOOD.open)
      hitMe(put, clip, f.x, f.x + f.face * ((FOE_SIZE[f.kind]?.half ?? 10) * 0.5), top, f.y - (FOE_SIZE[f.kind]?.high ?? 30) * 0.45, f.t);
    else if (f.stun > 24 && f.kind !== FOE.dummy) this.stars(put, clip, f.x, top, f.t);
    if (f.kind === FOE.rat && showsWay(f)) put('over', frameAt(clip('over', 'loop'), f.t), f.x, top + 6, { face: f.face });
    if (f.mark > 0) put('fx', frameAt(clip('fx', 'mark'), f.mark), f.x, f.y - 16);
  }

  private stars(put: Put, clip: ClipOf, x: number, y: number, t: number): void {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.09 + (i * Math.PI * 2) / 3;
      put('fx', frameAt(clip('fx', 'dizzy'), t + i * 7), x + Math.cos(a) * 15, y + Math.sin(a) * 4);
    }
  }
}

/** Red means do not touch. It breathes, so it reads even for eyes that do not see red well. */
export function rimOf(f: Foe, time: number): number | undefined {
  return moodOf(f) === MOOD.danger ? (time % 16 < 8 ? 0xff2a3c : 0xff8a6a) : undefined;
}

/** Gold stars around the head and a tongue hanging out: hit me now. */
export function hitMe(put: Put, clip: ClipOf, x: number, mouth: number, top: number, chin: number, t: number): void {
  for (let i = 0; i < 4; i++) {
    const a = t * 0.08 + (i * Math.PI) / 2;
    put('marks', frameAt(clip('marks', 'gold'), t + i * 5), x + Math.cos(a) * 20, top - 2 + Math.sin(a) * 6);
  }
  put('marks', frameAt(clip('marks', 'tongue'), t), mouth, chin);
}

/** Toppings are worn: chili makes his hands glow, an egg circles him, garlic hangs around. Flames are for whoever burns. */
function powers(h: Hero, time: number, y: number, put: Put, clip: ClipOf, hands: readonly number[] = []): void {
  if (h.act === ACT.down || h.act === ACT.signature) return;
  const round = (n: number) => [Math.cos(time * 0.07 + n) * 22, Math.sin(time * 0.07 + n) * 7] as const;
  if (h.chili)
    for (let i = 0; i + 1 < hands.length; i += 2)
      put('marks', frameAt(clip('marks', 'glow'), time + i * 7), h.x + (hands[i] ?? 0) * h.face, y + (hands[i + 1] ?? 0) + 2, {
        alpha: 0.85,
      });
  if (h.eggReady) put('marks', frameAt(clip('marks', 'egg'), time), h.x + round(0)[0], y - 24 + round(0)[1], { rim: 0xffe27a });
  if (h.garlic) for (const n of [2.1, 4.2]) put('marks', frameAt(clip('marks', 'clove'), time), h.x + round(n)[0], y - 20 + round(n)[1]);
}

/** The edge of somebody with chili on his hands: warm, and never the red of danger. */
const warm = (time: number): number => (time % 24 < 12 ? 0xffa53c : 0xffc96a);

/** Friends stand a step behind and a shade darker. Whoever plays at this screen is in front, at full brightness. */
const FRIEND_TINT = 0xd0c8e4;
const FRIEND_SHOT = 0.4;
const BACK = [-2, 3, 6, 1] as const;

const plays = (w: World, i: number): boolean => (w.screen >> i) % 2 === 1;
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
  more?: { face?: number; flash?: boolean; silver?: number; tint?: number; alpha?: number; rim?: number },
  /** Part of the place: gas floats in front of it. */
  back?: boolean,
) => void;
export type ClipOf = (sheet: string, name: string) => Clip;
