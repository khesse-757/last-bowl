import { spin } from './spin';
import { aimMarks } from './aimMark';
import { closeness } from './climbSet';
import { WebGLRenderer, type Texture } from 'pixi.js';
import { finaleDark, finaleLights } from './finaleLights';
import { finaleSky } from './finaleSet';
import { blockDark, blockGloom, blockLights, smoke } from './blockSet';
import { FogHoles } from '../sim/fog';
import { Rng } from '../sim/rng';
import type { Room } from '../sim/rooms';
import type { SimEvent } from '../sim/state';
import { FOG_SPAN, type World } from '../sim/world';
import { Backdrop, loadBits } from './backdrop';
import { Camera } from './camera';
import { Cast } from './cast';
import { Drift } from './drift';
import { Effects } from './effects';
import { Flat } from './blocks/flat';
import { blueLight, lampPosts } from './blue/light';
import { isBlue } from './blue/moon';
import { shaftDeep, turned } from './blue/ways';
import { UP } from '../sim/scenes/blue/plan';
import { topSky } from './blue/top';
import { STEP } from '../sim/scenes/finale';
import { gadgets, props } from './blocks/props';
import { SETS } from './blocks/sets';
import { blueAt, stoopLights, tinLight } from './storyBits';
import { melted } from './blocks/setsLate';
import { places } from '../sim/scenes/truck';
import { GasView } from './gasView';
import { Thunder } from './thunder';
import { Passage } from './passage';
import { Pipeline } from './pipeline';
import { AutoQuality } from './quality';
import { ScreenShow } from './screenShow';
import { stormBack } from './stormSet';
import { schoolBack, schoolFront } from './schoolSet';
import { rushBack, rushFront } from './rushSet';
import { freshBack, freshFront } from './freshSet';
import { FRESH, RUSH, SCHOOL } from '../sim/scenes/rooms';
import { Sheet, Stage } from './sheet';
import { bowlLight } from './villain';
import { fitView, WORLD, type View } from './view';

export class NoWebGL2 extends Error {}

/** Owns the canvas. Reads a world, never changes it. */
/** From its rise to its fall. */
const overStreet = (w: World): boolean => w.room.scene === 8 && w.run.part >= STEP.rises && w.run.part < STEP.dinner;

export class GameView {
  readonly camera = new Camera();
  readonly auto = new AutoQuality();
  readonly canvas: HTMLCanvasElement;
  view!: View;
  effects!: Effects;
  cast!: Cast;
  readonly sheets: Record<string, Sheet> = {};
  /** True once every picture of the game is here. */
  whole = false;
  /** Everything that is not on the first screen. */
  private rest: Promise<void> = Promise.resolve();
  /** 0 turns shake off. */
  shakeScale = 1;
  /** World pixels the lane is raised by, for thumbs. */
  raise = 0;
  /** Who passed the noodle school, one bit each. They hang on its wall. */
  diplomas = 0;
  /** `?wide`: one whole step smaller. */
  wide = false;
  /** How far the stink reaches across the picture, from the left. */
  fogReach = 1;
  /** Set by `?debug` or a link to pin the quality. */
  fixedQuality: number | null = null;
  private readonly fog = new FogHoles(FOG_SPAN, WORLD.height);
  private readonly pipeline: Pipeline;
  private readonly passage: Passage;
  private readonly stage = new Stage();
  private readonly gas = new GasView();
  private bits: Texture[] = [];
  private backdrop: Backdrop | null = null;
  private drift: Drift | null = null;
  private readonly screenShow = new ScreenShow();
  private readonly thunder = new Thunder();
  /** What comes up behind the roofs. */
  private readonly far = new Stage();
  /** Flat shapes in front of everybody. */
  private readonly over = new Flat();
  /** Flat shapes behind them: the sets and the furniture of a scene. */
  private readonly under = new Flat();
  private time = 0;

  private constructor(private readonly renderer: WebGLRenderer) {
    this.canvas = renderer.canvas as HTMLCanvasElement;
    this.pipeline = new Pipeline(renderer, this.fog);
    this.passage = new Passage(this.pipeline.old, this.pipeline.now);
  }

  static async create(): Promise<GameView> {
    const renderer = new WebGLRenderer();
    const options = { antialias: false, background: 0x07060d, autoDensity: true, powerPreference: 'high-performance' } as const;
    await renderer.init({ preferWebGLVersion: 2, ...options });
    // Pixi quietly falls back to WebGL 1, where our shader cannot compile
    if (renderer.context.webGLVersion !== 2) throw new NoWebGL2();
    const view = new GameView(renderer);
    const [first, bits] = await Promise.all([Sheet.loadFirst(view.sheets), loadBits()]);
    view.bits = bits;
    view.effects = new Effects(view.sheets);
    view.cast = new Cast(view.sheets);
    view.more = first.rest;
    return view;
  }

  private more: () => Promise<void> = async () => undefined;
  /** Brings the rest. The first screen comes before that, so nothing stands in its way. */
  fetchRest(): void {
    this.rest = this.more().then(() => void (this.whole = true));
  }
  /** Resolves when every picture is here. */
  ready(): Promise<void> {
    return this.rest;
  }

  /** One last look at a place without anybody in it. */
  leave(w: World): void {
    this.passage.leave(w, this.camera.x, this.camera.lift);
    this.cast.empty = true;
    this.effects.clear();
    this.draw(w);
    this.pipeline.keep();
    this.cast.empty = false;
  }
  /** On to the next one, which is already standing there. */
  travel(w: World): void {
    this.passage.begin(w, Math.round(this.camera.x), Math.round(this.camera.lift));
  }
  get travels(): boolean {
    return this.passage.on;
  }
  get halfway(): boolean {
    return this.passage.half;
  }
  /** Straight there. */
  arrive(): void {
    this.passage.stop();
  }
  /** One step of the way. True when everybody is there. */
  walk(): boolean {
    this.time += 1 / 60;
    return this.passage.step();
  }

  private turn = 0;
  async enter(room: Room['name'] | NonNullable<Room['place']>, far = 0): Promise<void> {
    // whoever leaves in the middle of a passage has left it
    this.passage.stop();
    const turn = ++this.turn;
    const [next] = await Promise.all([Backdrop.load(room, far), room === 'menu' ? undefined : this.rest]);
    // somebody wants to be somewhere else by now
    if (turn !== this.turn) return;
    const { scene, normals, gas } = this.pipeline;
    scene.removeChildren();
    this.backdrop = next;
    this.drift = new Drift(this.bits, new Rng(31), next.leaves);
    next.behind.addChild(this.far.color);
    scene.addChild(next.back, this.under.view, this.stage.color, this.over.view, this.drift.view, next.front);
    normals.addChild(this.stage.normal);
    gas.addChild(this.gas.view);
    this.effects.clear();
    this.cast.answers.clear();
  }

  resize(width: number, height: number): void {
    this.view = fitView(width, height, devicePixelRatio || 1, this.wide);
    this.renderer.resize(width, height, this.view.resolution);
    this.pipeline.resize(this.view);
  }

  get quality(): number {
    return this.fixedQuality ?? this.auto.tier;
  }

  on(e: SimEvent, w: World): void {
    this.cast.answers.on(e, w);
    this.effects.on(e);
    this.screenShow.on(e, w.me);
    this.thunder.on(e);
    const { type, n, dir } = e;
    if (type === 'shake' || type === 'boost' || type === 'bigone') this.camera.shake(n * this.shakeScale, type === 'shake' ? dir : 0);
    else if (type === 'bowl' && n < 0) this.camera.shake(8 * this.shakeScale, 0);
    else if (type === 'kaboom') this.camera.shake(7 * this.shakeScale, 0);
    else if (type === 'skyhammer') this.camera.shake((3 + n * 1.6) * this.shakeScale, 0);
    else if (type === 'slam') this.camera.shake((2 + n * 1.5) * this.shakeScale, 0);
  }

  /** The lamps fail, come back, and fail again. The last light of the shop goes out through the kitchen door. */
  private dim(w: World): void {
    const near = closeness(w);
    if (near) {
      const { width } = this.view;
      const [left, top] = [this.camera.x, this.camera.lift];
      const beat = near * (this.cast.reduceFlash ? 0.2 : 0.17 + 0.07 * Math.sin(w.run.tick * (0.1 + near * 0.14)));
      for (let i = 0; i < 4; i++) {
        this.over.box(left - 4, top - 4, 12 + i * 12, 280, 0xb7c94a, beat);
        this.over.box(left + width - 8 - i * 12, top - 4, 14 + i * 12, 280, 0xb7c94a, beat);
      }
    }
    if (w.room.scene === 8) {
      const night = finaleDark(w);
      if (night) this.over.box(this.camera.x - 4, this.camera.lift - 4, this.view.width + 8, 290, 0x0a0618, night);
    }
    const blue = blueAt(w);
    if (blue) this.over.box(this.camera.x - 4, this.camera.lift - 4, this.view.width + 8, 290, 0x0a1c78, 0.5 * blue);
    if (w.room.scene === 6) blockDark(w, (...b) => this.over.box(...b), this.camera.x, this.camera.lift, this.view.width);
    if (w.room.scene !== 1) return;
    const { part, partT } = w.run;
    const flicker = this.cast.reduceFlash ? 0.35 : partT % 13 < 6 ? 0.5 : 0.15;
    const dark = part === 1 ? (partT < 170 ? flicker : 0.2) : part === 2 ? 0.12 : part === 3 ? Math.min(0.55, partT / 120) : 0;
    if (dark) this.over.box(this.camera.x - 4, this.camera.lift - 4, this.view.width + 8, 290, 0x0a0618, dark);
  }

  /** One line for the tuning drawer. */
  get stats(): string {
    const { auto, view, quality } = this;
    return `${Math.round(auto.fps)} fps, worst ${auto.worst.toFixed(1)} ms, quality ${quality}, ${view.width} wide`;
  }

  /** One sim step's worth of looks: camera, leaves, sparks. */
  step(w: World): void {
    this.time += 1 / 60;
    const { width } = this.view;
    // the moon needs the top of the picture for its eye, so there the street sits a little lower
    this.camera.follow(w, width, this.raise * (overStreet(w) ? 0.55 : 1));
    this.effects.share = this.quality === 0 ? 0.5 : 1;
    this.effects.people = w.screen;
    this.effects.hot = w.heroes.map((h) => h.chili > 0);
    this.effects.step();
    this.cast.answers.step();
    this.thunder.step();
    this.screenShow.step();
    this.drift?.update(
      this.time,
      this.camera.x,
      Math.round(this.camera.lift),
      width,
      w.gas.puffs,
      w.fog,
      this.fogReach,
      this.quality === 0 ? 0.5 : 1,
    );
  }

  draw(w: World): void {
    if (!this.backdrop) return;
    const x = Math.round(this.camera.x);
    const lift = Math.round(this.camera.lift);
    const { width } = this.view;
    const low = this.quality === 0;
    this.fog.clear.set(w.fog.clear);
    // a truck stands still and the world runs past it
    if (w.room.scene === 5) {
      const p = places(w);
      this.backdrop.scroll(x + Math.round(w.run.d), lift, x, { ...p, x: p.x - x });
    } else this.backdrop.scroll(x, lift);
    this.under.begin(x, lift);
    // up becomes down, for everything that is not a hero
    const by = turned(w);
    // around the middle of the screen. The backdrop is raised for thumbs, and has to stay raised
    spin(this.under.view, width, 0, by);
    spin(this.backdrop.back, width, lift, by);
    if (w.room.scene) {
      SETS[w.room.scene]?.(this.under, w, w.run.tick);
      if (w.room.scene === 8) {
        const more = by ? 240 : 0;
        finaleSky(w, (...b) => this.under.box(...b), x - more, lift - more, width + more * 2);
        shaftDeep(this.under, w, x, width, lift);
      }
      if (w.room.scene === FRESH) freshBack(this.under, w);
      if (w.room.scene === RUSH) rushBack(this.under, w);
      if (w.room.out) stormBack(this.under, w, x, lift, width, this.cast.reduceFlash);
      if (w.room.scene === SCHOOL) schoolBack(this.under, w, this.diplomas);
      if (w.room.scene === 6) blockGloom(w, (...b) => this.under.box(...b), lift);
      lampPosts(this.under, w);
      if (isBlue(w) && (w.run.part === STEP.surface || (w.run.part === STEP.fall && lift < UP + 300))) topSky(this.under, w, x, width);
      props(this.under, w);
      gadgets(this.under, w);
    }
    const travels = this.passage.on;
    this.cast.empty ||= travels;
    this.far.begin();
    if (isBlue(w) || w.room.place === 'menu') this.cast.far(this.far, w, x);
    this.far.end();
    this.stage.begin();
    this.cast.width = this.view.width;
    this.cast.draw(this.stage, w, x, lift);
    this.effects.draw(this.stage, x, lift);
    this.stage.end();
    if (travels) this.cast.empty = false;
    if (travels) this.passage.draw(w, this.sheets, this.cast.nameOf, this.view.width, lift);
    this.over.begin(x, lift);
    this.dim(w);
    if (w.room.scene === RUSH) rushFront(this.over, w, x, width);
    if (w.room.scene === FRESH) freshFront(this.over, w);
    if (w.room.scene === SCHOOL) schoolFront(this.over, w);
    this.thunder.draw(this.over, w);
    if (!travels) this.cast.answers.marks(this.over, w);
    if (!travels) aimMarks(this.over, w);
    melted(this.over, w);
    if (isBlue(w)) blueLight(this.over, w, x, width, lift);
    // the light of the last fart is still in everybody's eyes
    if (w.room.scene === 8 && w.run.part === STEP.dinner && w.run.partT < 76)
      this.over.box(x - 4, lift - 10, width + 8, 300, 0xffffff, Math.min(1, 1 - (w.run.partT - 12) / 64));
    this.gas.update(w.gas.puffs, x, lift, low, w.screen);
    const lights = this.backdrop.lights(x, lift, this.view.width, this.time, this.cast.reduceFlash).slice(0, low ? 4 : 12);
    if (w.room.scene === 8) lights.unshift(...finaleLights(w, x, lift));
    lights.unshift(...tinLight(w, x, lift), ...stoopLights(w, x, lift, this.view.width));
    if (w.room.scene === 6) lights.unshift(...blockLights(w, x, lift, this.view.width).slice(0, low ? 4 : 11));
    // when the crew travels, dinner has already left
    const dinner = this.cast.empty || travels ? null : bowlLight(w, x, lift, this.view.width);
    if (dinner) lights.unshift(dinner);
    const shake = [Math.round(this.camera.shakeX), Math.round(this.camera.shakeY)] as const;
    const frame = {
      camera: x,
      lift,
      time: this.time,
      fog: this.fogReach,
      thick: w.room.scene === 6 ? smoke(w) : w.room.fog,
      quality: this.quality,
      lights,
      shake,
      show: this.screenShow.pick(w, x, lift, this.cast.reduceFlash),
    };
    this.pipeline.render(frame, travels ? this.passage.view : undefined);
  }
}
