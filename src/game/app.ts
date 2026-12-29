import { Synth } from '../audio/synth';
import { readPads } from '../input/gamepad';
import { Keyboard } from '../input/keyboard';
import { TouchControls } from '../input/touch';
import { GameView } from '../render/gameView';
import { HERO, PHASE } from '../sim/state';
import { defaultTuning, type Tuning } from '../sim/tuning';
import { ROOMS } from '../sim/rooms';
import type { World } from '../sim/world';
import { debugPanel, savedTuning } from '../ui/debugPanel';
import { button, el } from '../ui/dom';
import { Hud } from '../ui/hud';
import { pauseScreen, roomScreen, settingsScreen, titleScreen, type Choices } from '../ui/menus';
import { loadSave, loadSettings, saveBestWave, saveSettings, type Settings } from './settings';
import { debugTools, guardPage, safeArea, safeAreaProbe, titleWorld } from './page';
import { Session } from './session';

const STEP_MS = 1000 / 60;
const TOUCH_RAISE = 46;

/** Title, room picker, play and pause. Wires input, sim, picture and sound together. */
export class App {
  private readonly settings: Settings = loadSettings();
  private readonly synth = new Synth();
  private readonly tune: Tuning;
  private readonly hud: Hud;
  private readonly touch: TouchControls;
  private readonly keyboard = new Keyboard(() => this.togglePause());
  private readonly choices: Choices = { hero: HERO.jarl, room: 0, friend: false };
  private readonly pauseButton = button('II', () => this.togglePause(), 'pause');
  private readonly probe = safeAreaProbe();
  private readonly debug: ReturnType<typeof debugPanel> | null;
  private session: Session | null = null;
  private title: World;
  private screen: HTMLElement | null = null;
  private last = 0;
  private owed = 0;
  private startHeld = false;

  static async start(root: HTMLElement): Promise<App> {
    const view = await GameView.create();
    const app = new App(root, view);
    await app.showTitle();
    requestAnimationFrame((t) => app.frame(t));
    return app;
  }

  private constructor(
    private readonly root: HTMLElement,
    private readonly view: GameView,
  ) {
    const wantsDebug = new URLSearchParams(location.search).has('debug');
    this.tune = wantsDebug ? savedTuning() : defaultTuning();
    this.hud = new Hud(view);
    this.touch = new TouchControls(root);
    this.title = titleWorld();
    this.pauseButton.setAttribute('aria-label', 'Pause');
    root.replaceChildren(view.canvas, this.hud.canvas, this.touch.root, this.pauseButton, this.probe);
    root.append(el('div', 'turn', 'Turn your phone sideways. The street is wide.'));
    this.debug = wantsDebug ? debugPanel(this.tune, { tools: debugTools(() => this.session?.world) }) : null;
    if (this.debug) {
      root.append(this.debug.root);
      Object.assign(window, { bowl: this });
    }
    guardPage(root, {
      resize: () => this.resize(),
      tapped: () => this.synth.unlock(),
      hidden: () => {
        this.synth.sleep();
        if (this.session && !this.screen) this.togglePause();
      },
    });
    this.applySettings();
    this.resize();
  }

  private show(screen: HTMLElement | null): void {
    this.screen?.remove();
    this.screen = screen;
    if (screen) this.root.append(screen);
    const playing = !!this.session && !screen;
    this.keyboard.enabled = this.touch.enabled = playing;
    this.keyboard.clear();
    this.touch.clear();
    this.touch.root.classList.toggle('on', !!this.session && this.isTouch);
    this.pauseButton.hidden = !playing;
  }

  private get isTouch(): boolean {
    return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  }

  private async showTitle(): Promise<void> {
    this.session = null;
    this.hud.clear();
    await this.view.enter('street');
    this.resize();
    const best = loadSave().bestWave ?? 0;
    this.show(titleScreen(() => this.showRooms(), () => this.showSettings(() => void this.showTitle()), best)); // prettier-ignore
  }

  private showRooms(): void {
    this.show(roomScreen(this.choices, () => void this.play(), () => void this.showTitle())); // prettier-ignore
  }

  private showSettings(back: () => void): void {
    const changed = (key: keyof Settings) => {
      this.applySettings();
      saveSettings(this.settings);
      if (key === 'farts') this.synth.fart(this.choices.hero);
      if (key === 'effects') this.synth.tone({ from: 440, seconds: 0.1 });
    };
    this.show(settingsScreen(this.settings, changed, back));
  }

  private async play(): Promise<void> {
    const { hero, room, friend } = this.choices;
    if (this.isTouch) void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
    await this.view.enter(ROOMS[room]?.name ?? 'street');
    const heroes = [hero, friend ? (hero === HERO.jarl ? HERO.coach : HERO.jarl) : -1, -1, -1];
    const seed = Math.floor(performance.now() * 1000) >>> 0;
    this.hud.clear();
    this.session = new Session(seed, room, { heroes, robots: friend ? [1] : [] }, this.tune, this.view, this.hud, this.synth);
    this.resize();
    this.view.camera.snap(this.session.world, this.view.view.width, this.view.raise);
    this.hud.say(
      ROOMS[room]?.title ?? '',
      this.isTouch ? 'Jump, then jump again in the air' : 'Space jumps. Again in the air, for science.',
      2.6,
    );
    this.show(null);
  }

  private togglePause(): void {
    if (!this.session) return;
    if (this.screen) return this.show(null);
    this.show(pauseScreen(() => this.show(null), () => this.showSettings(() => this.togglePauseBack()), () => void this.showTitle())); // prettier-ignore
  }

  private togglePauseBack(): void {
    this.show(null);
    this.togglePause();
  }

  private applySettings(): void {
    const { shake, reduceFlash, effects, farts } = this.settings;
    this.view.shakeScale = shake;
    this.view.cast.reduceFlash = reduceFlash;
    this.synth.volumes(effects, farts);
    this.placeTouch();
  }

  private placeTouch(): void {
    this.touch.place(this.root.clientWidth, this.root.clientHeight, safeArea(this.probe), this.settings);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.root;
    if (!clientWidth || !clientHeight) return;
    this.view.resize(clientWidth, clientHeight);
    // the title keeps its buttons under everyone's feet too
    this.view.raise = !this.session || this.isTouch ? TOUCH_RAISE : 0;
    this.view.fogReach = this.session ? 1 : 0.42;
    this.hud.resize();
    const { x, y, scale, resolution } = this.view.view;
    const inset = safeArea(this.probe);
    const world = (css: number, bar: number) => Math.max(0, Math.ceil((css * resolution - bar) / scale));
    this.hud.inset = { left: world(inset.left, x), right: world(inset.right, x), top: world(inset.top, y) };
    this.placeTouch();
    this.view.camera.snap(this.session?.world ?? this.title, this.view.view.width, this.view.raise);
  }

  private readPeople(): number[] {
    const pads = readPads();
    const start = pads.some((p) => p.start);
    if (start && !this.startHeld) this.togglePause();
    this.startHeld = start;
    return [this.keyboard.read() | this.touch.read() | (pads[0]?.bits ?? 0)];
  }

  private frame(now: number): void {
    const ms = now - this.last;
    this.last = now;
    if (ms < 250 && this.view.auto.frame(ms) && this.debug) {
      const { auto, view } = this.view;
      this.debug.stats.textContent = `${Math.round(auto.fps)} fps, worst ${auto.worst.toFixed(1)} ms, quality ${this.view.quality}, ${view.width} wide`;
    }
    // a slow frame catches up by at most five steps, so a stall never snowballs
    this.owed = Math.min(this.owed + ms, STEP_MS * 5);
    while (this.owed >= STEP_MS - 0.5) {
      this.owed = Math.max(0, this.owed - STEP_MS);
      this.step();
    }
    if (this.session) this.session.draw();
    else this.view.draw(this.title);
    requestAnimationFrame((t) => this.frame(t));
  }

  private step(): void {
    const people = this.readPeople();
    if (!this.session) {
      this.title.run.tick++;
      this.view.step(this.title);
      return;
    }
    if (this.screen) return;
    this.session.step(people);
    const { world } = this.session;
    const me = world.heroes[0];
    if (me) this.touch.meter(me.gas, this.tune.gas.specialCost, this.tune.gas.boostCost);
    if (world.run.phase === PHASE.over && world.run.t === 1) saveBestWave(world.run.bestWave);
  }
}
