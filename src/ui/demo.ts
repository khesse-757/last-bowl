import { Bot } from '../bot/bot';
import { Cast } from '../render/cast';
import { Effects } from '../render/effects';
import { FlatStage } from '../render/flatStage';
import { CLOUDS } from '../render/gasView';
import type { Sheet } from '../render/sheet';
import { spawnFoe } from '../sim/enemies';
import { FLOOR } from '../sim/rooms';
import { pack, unpack } from '../sim/snapshot';
import { startScene } from '../sim/scenes';
import { FIRST_SCENE } from '../sim/scenes/rooms';
import { ACT, type Foe, type Hero } from '../sim/state';
import { defaultTuning } from '../sim/tuning';
import { World } from '../sim/world';
import { Desk } from './desk';
import { Words } from './words';

/** A tiny fight that plays itself, always the same way. It is the real game, so it can never show something that is not true. */
export interface Demo {
  hero: number;
  foe?: number;
  /** Where the hero stands, and how far away the other one is. */
  x?: number;
  gap: number;
  /** Steps until it starts over. */
  last: number;
  begin?: (w: World, f: Foe | undefined, h: Hero) => void;
  /** Bosses fight in their own place: the scene, the part of it, the dice, and how many steps have gone by already. A robot plays. */
  at?: { scene: number; part: number; seed: number; skip: number };
  /** How much more of the world fits into the picture. */
  wide?: number;
  /** Which buttons he presses at a step. */
  play?: (t: number, w: World, f: Foe | undefined, h: Hero) => number;
  /** The middle of the picture, ahead of the hero. */
  look?: number;
  /** Friends who are in the picture too. */
  friends?: readonly number[];
  /** The picture goes up with him. */
  follow?: boolean;
  /** Meters and the like, over the finished picture. */
  over?: (g: CanvasRenderingContext2D, w: World, t: number) => void;
}

/** The little fight itself, without a picture. */
export class DemoFight {
  world!: World;
  foe: Foe | undefined;
  t = 0;
  /** Steps since he was beaten: a moment to enjoy it, and then again from the top. */
  private over = 0;

  private bot: Bot | undefined;

  constructor(readonly demo: Demo) {
    this.restart();
  }

  restart(): void {
    const { hero, foe, x = 400, gap, begin, friends = [], at } = this.demo;
    this.t = 0;
    this.over = 0;
    if (at) return this.boss(at);
    const w = new World(5, 0, [hero, ...friends], defaultTuning());
    this.world = w;
    w.foes = [];
    Object.assign(w.run, { a: 1, c: 0 });
    const h = w.heroes[0] as Hero;
    Object.assign(h, { x, y: FLOOR, face: 1 });
    this.foe = foe === undefined ? undefined : Object.assign(spawnFoe(w, foe, x + gap, FLOOR), { rest: 24, face: -1 });
    begin?.(w, this.foe, h);
  }

  /** The real scene with the real boss, wound forward to the moment worth showing. */
  private boss(at: NonNullable<Demo['at']>): void {
    const w = new World(at.seed, FIRST_SCENE + at.scene - 1, [this.demo.hero], defaultTuning());
    this.world = w;
    startScene(w, at.part);
    this.bot = new Bot(0, at.seed);
    // getting there takes a slow phone half a second, so it only does that once
    const key = `${at.scene} ${at.part} ${at.seed} ${at.skip} ${this.demo.hero}`;
    const known = SEEN.get(key);
    if (known) unpack(w, known);
    else {
      for (let n = 0; n < at.skip; n++) w.step([this.bot.think(w), 0, 0, 0]);
      SEEN.set(key, pack(w));
    }
    this.foe = w.foes.find((f) => f.kind === this.demo.foe);
  }

  /** One step. Returns false when it started over. */
  step(): boolean {
    if (this.t >= this.demo.last || this.over > 55) {
      this.restart();
      return false;
    }
    const w = this.world;
    const h = w.heroes[0] as Hero;
    const press = this.bot ? this.bot.think(w) : h.act === ACT.down ? 0 : (this.demo.play?.(this.t, w, this.foe, h) ?? 0);
    w.step([press, 0, 0, 0]);
    this.t++;
    if (this.foe && !w.foes.includes(this.foe)) this.over++;
    return true;
  }
}

/** Boss fights that were wound forward before. */
const SEEN = new Map<string, Uint8Array>();

/** The same fight on a canvas in a menu. */
export class DemoShow implements Show {
  private readonly fight: DemoFight;
  private readonly g: CanvasRenderingContext2D;
  private readonly cast: Cast;
  private readonly effects: Effects;
  private readonly words = new Words();
  private readonly desk = new Desk();
  /** Where the picture looks. It follows the two of them, slowly. */
  private middle = 0;
  private lift = 0;

  constructor(canvas: HTMLCanvasElement, sheets: Readonly<Record<string, Sheet>>, demo: Demo) {
    this.fight = new DemoFight(demo);
    this.g = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.cast = new Cast(sheets);
    this.cast.width = canvas.width;
    this.effects = new Effects(sheets);
    this.middle = this.start;
  }

  private get start(): number {
    const { x = 400, gap, look = gap / 2, at } = this.fight.demo;
    return at ? (this.fight.world.heroes[0]?.x ?? x) + look : x + look;
  }

  step(): void {
    if (!this.fight.step()) {
      this.middle = this.start;
      this.effects.clear();
      this.words.clear();
    }
    const w = this.fight.world;
    const h = w.heroes[0] as Hero;
    const f = this.fight.foe;
    const both = f && w.foes.includes(f) && Math.abs(f.x - h.x) < this.g.canvas.width - 50;
    const aim = both ? (f.x + h.x) / 2 : h.x + (this.fight.demo.look ?? 0);
    // only when somebody is about to walk out of it
    const off = aim - this.middle;
    if (Math.abs(off) > 16) this.middle += (off - Math.sign(off) * 16) * 0.12;
    this.effects.hot = w.heroes.map((h) => h.chili > 0);
    for (const e of w.events) {
      this.effects.on(e);
      this.words.on(e);
    }
    this.effects.step();
    this.words.step();
  }

  draw(): void {
    const { g } = this;
    const { width, height } = g.canvas;
    const w = this.fight.world;
    const camera = Math.round(this.middle - width / 2);
    const low = FLOOR - (height - 12);
    const want = this.fight.demo.follow ? Math.min(low, (w.heroes[0] as Hero).y - height * 0.72) : low;
    this.lift = this.lift ? this.lift + (want - this.lift) * 0.2 : low;
    const lift = Math.round(this.lift);
    const ground = FLOOR - lift - 2;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#2c2050';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#352a60';
    for (let x = -(((camera % 32) + 32) % 32); x < width; x += 32) g.fillRect(x, 0, 16, height);
    g.fillStyle = '#4a2f52';
    g.fillRect(0, ground, width, height);
    g.fillStyle = '#6a4468';
    g.fillRect(0, ground, width, 2);
    const stage = new FlatStage(g);
    this.cast.far(stage, w, camera);
    this.cast.draw(stage, w, camera, lift);
    this.effects.draw(stage, camera, lift);
    // farts: round puffs with a clear edge and a lighter top, back to front
    for (const p of w.gas.puffs) {
      const left = 1 - p.age / p.life;
      const color = `#${(CLOUDS[p.color] ?? 0xffffff).toString(16).padStart(6, '0')}`;
      const r = Math.max(2, Math.round(p.radius * 0.62 * (0.5 + left * 0.5)));
      const [x, y] = [Math.round(p.x - camera), Math.round(p.y - lift)];
      g.globalAlpha = Math.min(1, 0.25 + left);
      disc(g, x, y, r, color);
      g.globalAlpha *= 0.4;
      disc(g, x - Math.round(r * 0.25), y - Math.round(r * 0.3), Math.round(r * 0.55), '#ffffff');
    }
    g.globalAlpha = 1;
    this.desk.begin(width, height, []);
    this.words.draw(this.desk, g, w, camera, lift);
    this.fight.demo.over?.(g, w, this.fight.t);
  }
}

/** A circle out of whole pixels. */
function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  g.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    g.fillRect(x - half, y + dy, half * 2 + 1, 1);
  }
}

/** Anything that moves in a menu. */
export interface Show {
  step(): void;
  draw(): void;
}

/** Runs moving pictures for as long as their screen is up. */
export function runShows(root: HTMLElement, shows: () => readonly Show[]): void {
  let begun = false;
  let last = 0;
  const tick = (now: number) => {
    if (begun && !root.isConnected) return;
    begun ||= root.isConnected;
    // real speed, and never a long jump after a pause
    const steps = Math.min(4, Math.round((now - last) / (1000 / 60)));
    if (steps > 0) {
      last = now;
      for (const s of shows()) {
        for (let i = 0; i < steps; i++) s.step();
        s.draw();
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
