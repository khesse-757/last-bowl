import { Container, type Sprite } from 'pixi.js';
import { FLOOR } from '../sim/rooms';
import { theStink } from '../sim/scenes/chase';
import { ACT, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import type { Cast } from './cast';
import { frameAt } from './clips';
import { Flat } from './blocks/flat';
import { heroFrame } from './pose';
import { Stage, type Sheet } from './sheet';

/** Steps from one place to the next, and how wide the piece of town between them is. */
export const TRAVEL = { steps: 132, gap: 210, drop: 60 } as const;
/** What the evening light does to them, so nobody changes color on arrival. */
const LIT = 0xe6def6;

interface Walker {
  hero: Hero;
  from: { x: number; y: number };
  to: { x: number; y: number };
}
export interface Spot {
  x: number;
  y: number;
}

const ease = (u: number): number => u * u * (3 - 2 * u);
/** Which way the next place lies. Onto the truck you fall. */
export const wayTo = (scene: number): 'right' | 'down' => (scene === 5 ? 'down' : 'right');

/** How far both pictures have moved after `t` steps: the old one away from 0, the new one towards it. */
export function slide(t: number, scene: number, width: number, height = 270): { old: Spot; now: Spot; u: number } {
  const u = ease(Math.max(0, Math.min(1, t / TRAVEL.steps)));
  const down = wayTo(scene) === 'down';
  const far = down ? height + TRAVEL.drop : width + TRAVEL.gap;
  const at = (d: number): Spot => (down ? { x: 0, y: Math.round(d) } : { x: Math.round(d), y: 0 });
  return { old: at(-far * u), now: at(far * (1 - u)), u };
}

function onScreen(w: World, x: number, lift: number): Spot | null {
  const s = theStink(w);
  return s && { x: s.x - x, y: s.y - lift };
}

/** A curve ahead of the crew, from where it was seen last to where it will be seen next. Out of the picture is just out of the picture. */
export function flies(from: Spot | null, to: Spot | null, u: number, width: number, ground: number): Spot {
  const edge = (x: number) => Math.max(-140, Math.min(width + 140, x));
  const a = from ? { x: edge(from.x), y: Math.min(420, from.y) } : { x: -140, y: ground - 90 };
  const b = to ? { x: edge(to.x), y: Math.min(420, to.y) } : { x: width + 140, y: ground - 90 };
  const v = ease(Math.max(0, Math.min(1, u)));
  const bend = (p: number, c: number, q: number) => (1 - v) ** 2 * p + 2 * (1 - v) * v * c + v * v * q;
  return { x: bend(a.x, width * 0.8, b.x), y: bend(a.y, ground - 110, b.y) };
}

/** The way from one scene to the next. The old place slides off, the next one slides in, and the crew runs all the way in front of both. */
export class Passage {
  readonly view = new Container();
  private readonly between = new Flat();
  private readonly stage = new Stage();
  private walkers: Walker[] = [];
  private scene = 0;
  private t = -1;
  private left: Spot[] = [];
  private thiefFrom: Spot | null = null;
  private thiefTo: Spot | null = null;

  constructor(old: Sprite, now: Sprite) {
    this.view.addChild(now, old, this.between.view, this.stage.color);
    this.old = old;
    this.now = now;
  }
  private readonly old: Sprite;
  private readonly now: Sprite;

  get on(): boolean {
    return this.t >= 0;
  }
  get half(): boolean {
    return this.t > TRAVEL.steps * 0.5;
  }

  /** Remembers where everybody stood in the old picture. */
  leave(w: World, x: number, lift: number): void {
    this.left = w.heroes.map((h) => ({ x: h.x - x, y: h.y - lift }));
    this.thiefFrom = onScreen(w, x, lift);
  }
  /** Off to where they stand in the new one. */
  begin(w: World, x: number, lift: number): void {
    this.scene = w.room.scene ?? 0;
    this.t = 0;
    this.thiefTo = onScreen(w, x, lift);
    this.walkers = w.heroes.flatMap((hero, i) =>
      hero.on ? [{ hero, from: this.left[i] ?? { x: -40, y: FLOOR - lift }, to: { x: hero.x - x, y: hero.y - lift } }] : [],
    );
  }
  stop(): void {
    this.t = -1;
  }
  /** True on the step it is over. */
  step(): boolean {
    if (!this.on || ++this.t < TRAVEL.steps) return false;
    this.stop();
    return true;
  }

  draw(w: World, sheets: Readonly<Record<string, Sheet>>, names: Cast['nameOf'], width: number, lift: number): void {
    const { old, now, u } = slide(this.t, this.scene, width);
    this.old.position.set(old.x, old.y);
    this.now.position.set(now.x, now.y);
    this.between.begin(0, 0);
    if (wayTo(this.scene) === 'down') this.sky(old.y + 270, width);
    else this.street(old.x + width, FLOOR - lift);
    this.stage.begin();
    this.thief(sheets, width, FLOOR - lift);
    for (const o of this.walkers) this.walker(w, o, u, sheets, names);
    this.stage.end();
  }

  private walker(w: World, { hero, from, to }: Walker, u: number, sheets: Readonly<Record<string, Sheet>>, names: Cast['nameOf']): void {
    const sheet = sheets[names(hero)];
    if (!sheet) return;
    const falls = wayTo(this.scene) === 'down';
    // up first and then down, like any good leap off a roof
    const hop = falls ? Math.sin(Math.min(1, u * 1.15) * Math.PI) * 46 : 0;
    const h = { ...hero, act: ACT.free, grounded: falls && u < 0.97 ? 0 : 1, vx: u > 0.97 ? 0 : 3, vy: u < 0.35 ? -3 : 3, x: this.t * 3.4, face: 1, boostT: 99, airT: 255, airMove: 0, turnT: 99, stopT: 99, landT: 99, crouch: 0, charge: 0, shootT: 0, fly: 0 }; // prettier-ignore
    this.stage.draw({
      sheet,
      frame: heroFrame(w, h, sheet.info),
      x: from.x + (to.x - from.x) * u,
      y: from.y + (to.y - from.y) * u - hop,
      tint: LIT,
    });
  }

  /** There is only ever one of it. It leaves from where it was and is where it has to be when the crew gets there. */
  private thief(sheets: Readonly<Record<string, Sheet>>, width: number, ground: number): void {
    const sheet = sheets.villain;
    const clip = sheet?.info.clips.fly;
    if (!sheet || !clip) return;
    const { x, y } = flies(this.thiefFrom, this.thiefTo, this.t / TRAVEL.steps, width, ground);
    this.stage.draw({
      sheet,
      frame: frameAt(clip, this.t),
      x,
      y: y + Math.sin(this.t * 0.12) * 6 * Math.sin((this.t / TRAVEL.steps) * Math.PI),
    });
  }

  /** The bit of town between two places: a brick corner, a lit window, a lamp, and noodles on the ground. */
  private street(x: number, ground: number): void {
    const to = this.between;
    const w = TRAVEL.gap;
    if (this.scene === 2) return this.pantry(x, ground);
    to.box(x, 0, w, ground, 0x3d2a52);
    for (let row = 0; row * 12 < ground; row++)
      for (let k = row % 2 ? 6 : 18; k < w - 20; k += 30) to.box(x + k, row * 12, 18, 2, 0x4e3866);
    for (const s of [0, w - 14]) {
      to.box(x + s, 0, 14, ground, 0x2c1f42);
      to.box(x + s + (s ? 0 : 12), 0, 2, ground, 0x6d5684);
    }
    for (const [k, top] of [[42, 34], [136, 34], [42, 100], [136, 100]] as const) {
      to.box(x + k - 2, top - 2, 34, 40, 0x1a1026);
      to.box(x + k, top, 30, 36, top + k === 136 || k + top === 170 ? 0xffc145 : 0x2a2148);
      to.box(x + k + 14, top, 2, 36, 0x1a1026);
      to.box(x + k, top + 17, 30, 2, 0x1a1026);
      to.box(x + k - 4, top + 38, 38, 3, 0x8f82ac);
    } // prettier-ignore
    to.box(x, ground, w, 280 - ground, 0x241a36);
    to.box(x, ground, w, 3, 0x8f82ac);
    for (let k = 0; k < w; k += 26) to.box(x + k, ground + 14 + ((k / 26) % 3) * 9, 16, 2, 0x382a50);
    // dinner went this way
    for (let k = 14; k < w - 20; k++) to.box(x + k, ground + 5 + Math.round(Math.sin(k * 0.22) * 2), 1, 2, 0xffd98a);
  }

  /** Between the shop and its kitchen: a dark passage, shelves of jars, and a curtain that still moves. */
  private pantry(x: number, ground: number): void {
    const to = this.between;
    const w = TRAVEL.gap;
    to.box(x, 0, w, ground, 0x24183c);
    for (const y of [52, 96]) {
      to.box(x + 24, y + 18, w - 48, 4, 0x9a5a2c);
      to.box(x + 24, y + 18, w - 48, 1, 0xd0904a);
      for (let k = 0; k < 10; k++) {
        const high = 9 + ((k * 7) % 3) * 3;
        to.box(x + 30 + k * 15, y + 18 - high, 10, high, [0x8f1c34, 0x5f7f3b, 0xc97a1c, 0x3f7a8a][(k + y) % 4]!);
        to.box(x + 30 + k * 15, y + 18 - high, 10, 2, 0xf0dfbd);
      }
    }
    for (const s of [0, w - 16]) {
      to.box(x + s, 0, 16, ground, 0x5a2a28);
      to.box(x + s + 2, 0, 2, ground, 0x9a4a3a);
      // half a curtain, pushed aside by something big
      const sway = Math.sin(this.t * 0.16 + s) * 5;
      for (let k = 0; k < 4; k++) to.box(x + s - 10 + k * 9 + (sway * k) / 3, 24, 9, 44 - k * 4, k % 2 ? 0x2c62e0 : 0x3f7ae8);
    }
    to.box(x, ground, w, 280 - ground, 0x4a2448);
    to.box(x, ground, w, 3, 0x9a5a7a);
    for (let k = 14; k < w - 20; k++) to.box(x + k, ground + 5 + Math.round(Math.sin(k * 0.22) * 2), 1, 2, 0xffd98a);
  }

  /** Night air, with the lines you see when you fall. */
  private sky(y: number, width: number): void {
    const to = this.between;
    to.box(0, y, width, TRAVEL.drop, 0x1a1230);
    for (let i = 0; i < 14; i++) {
      const top = 300 - ((this.t * (7 + (i % 4)) + i * 67) % 380);
      to.box((i * 97 + 20) % width, top, 1, 26 + (i % 3) * 12, 0xdfe8ff, 0.5);
    }
  }
}
