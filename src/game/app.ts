import { Synth } from '../audio/synth';
import { canTouch, Controls } from '../input/controls';
import { keyText } from '../input/layouts';
import { GameView } from '../render/gameView';
import { HERO } from '../sim/state';
import { defaultTuning, type Tuning } from '../sim/tuning';
import { ROOMS } from '../sim/rooms';
import type { World } from '../sim/world';
import { debugPanel, savedTuning } from '../ui/debugPanel';
import { button, el } from '../ui/dom';
import { Hud } from '../ui/hud';
import { pauseScreen, roomScreen, settingsScreen, titleScreen, type Choices } from '../ui/menus';
import { relabel } from '../ui/keycaps';
import { showcaseScreen } from '../ui/showcase';
import { loadSave, loadSettings, saveBestWave, saveSettings, type Settings } from './settings';
import { runLoop } from './loop';
import { debugTools, guardPage, isTall, onSecondFinger, safeArea, safeAreaProbe, titleWorld } from './page';
import { Session } from './session';

const TOUCH_RAISE = 46;

/** Title, room picker, play and pause. Wires input, sim, picture and sound together. */
export class App {
  private readonly settings: Settings = loadSettings();
  private readonly synth = new Synth();
  private readonly tune: Tuning;
  private readonly hud: Hud;
  private readonly controls: Controls;
  private readonly choices: Choices = { hero: HERO.jarl, room: 0, friend: false };
  private readonly pauseButton = button('II', () => this.togglePause(), 'pause');
  private readonly probe = safeAreaProbe();
  private readonly debug: ReturnType<typeof debugPanel> | null;
  private session: Session | null = null;
  private title: World;
  private screen: HTMLElement | null = null;

  static async start(root: HTMLElement): Promise<App> {
    const view = await GameView.create();
    const app = new App(root, view);
    await app.showTitle();
    runLoop({
      step: () => app.step(),
      draw: () => app.draw(),
      frame: (ms) => view.auto.frame(ms) && app.debug && (app.debug.stats.textContent = view.stats),
    });
    return app;
  }

  private constructor(
    private readonly root: HTMLElement,
    private readonly view: GameView,
  ) {
    const wantsDebug = new URLSearchParams(location.search).has('debug');
    this.tune = wantsDebug ? savedTuning() : defaultTuning();
    this.controls = new Controls(root, () => this.togglePause(), relabel);
    this.hud = new Hud(view, this.controls.guide);
    this.title = titleWorld();
    this.pauseButton.setAttribute('aria-label', 'Pause');
    onSecondFinger(this.pauseButton, () => this.togglePause());
    root.replaceChildren(view.canvas, this.hud.canvas, this.controls.touch.root, this.pauseButton, this.probe);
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
    // size first: the controls are placed around the picture
    this.resize();
    this.applySettings();
  }

  private show(screen: HTMLElement | null): void {
    this.screen?.remove();
    this.screen = screen;
    if (screen) this.root.append(screen);
    const playing = !!this.session && !screen;
    this.controls.enable(playing);
    this.controls.touch.root.classList.toggle('on', !!this.session && canTouch());
    this.pauseButton.hidden = !playing;
  }

  private async showTitle(): Promise<void> {
    this.session = null;
    this.hud.clear();
    await this.view.enter('street');
    this.resize();
    const best = loadSave().bestWave ?? 0;
    this.show(titleScreen(() => this.showRooms(), () => this.showCrew(() => void this.showTitle()), () => this.showSettings(() => void this.showTitle()), best)); // prettier-ignore
  }

  private showRooms(): void {
    this.show(roomScreen(this.choices, () => void this.play(), () => void this.showTitle())); // prettier-ignore
  }

  private showCrew(back: () => void): void {
    const tryIt = (hero: number) => {
      Object.assign(this.choices, { hero, room: 0, friend: false });
      void this.play();
    };
    const hero = this.session?.world.heroes[0]?.kind ?? this.choices.hero;
    this.show(
      showcaseScreen({
        sheets: this.view.sheets,
        tune: this.tune,
        guide: this.controls.guide,
        hero,
        tryIt,
        back,
        midRun: !!this.session && !this.session.world.room.practice,
      }),
    );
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
    if (canTouch()) void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
    await this.view.enter(ROOMS[room]?.name ?? 'street');
    const heroes = [hero, friend ? (hero === HERO.jarl ? HERO.coach : HERO.jarl) : -1, -1, -1];
    const seed = Math.floor(performance.now() * 1000) >>> 0;
    this.hud.clear();
    this.session = new Session(seed, room, { heroes, robots: friend ? [1] : [] }, this.tune, this.view, this.hud, this.synth);
    this.resize();
    this.view.camera.snap(this.session.world, this.view.view.width, this.view.raise);
    this.hud.say(ROOMS[room]?.title ?? '', keyText(this.controls.guide, 'Press {jump}, then {jump} again in the air.'), 2.6);
    this.show(null);
  }

  private togglePause(): void {
    if (!this.session) return;
    if (this.screen) return this.show(null);
    const again = () => (this.show(null), this.togglePause());
    this.show(pauseScreen(this.controls.guide, () => this.show(null), () => this.showCrew(again), () => this.showSettings(again), () => void this.showTitle())); // prettier-ignore
  }

  private applySettings(): void {
    const { shake, reduceFlash, effects, farts, keys } = this.settings;
    this.view.shakeScale = shake;
    this.view.cast.reduceFlash = reduceFlash;
    this.synth.volumes(effects, farts);
    this.controls.layout = keys;
    this.placeTouch();
  }

  private placeTouch(): void {
    this.controls.touch.place(this.root.clientWidth, this.root.clientHeight, safeArea(this.probe), this.settings, this.hud.portrait());
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.root;
    if (!clientWidth || !clientHeight) return;
    this.view.resize(clientWidth, clientHeight);
    if (isTall() && this.session && !this.screen) this.togglePause();
    // the title keeps its buttons under everyone's feet too
    this.view.raise = !this.session || canTouch() ? TOUCH_RAISE : 0;
    this.view.fogReach = this.session ? 1 : 0.42;
    this.hud.resize();
    const { x, y, scale, resolution } = this.view.view;
    const inset = safeArea(this.probe);
    const world = (css: number, bar: number) => Math.max(0, Math.ceil((css * resolution - bar) / scale));
    this.hud.inset = { left: world(inset.left, x), right: world(inset.right, x), top: world(inset.top, y) };
    this.placeTouch();
    this.view.camera.snap(this.session?.world ?? this.title, this.view.view.width, this.view.raise);
  }

  private draw(): void {
    if (this.session) this.session.draw();
    else this.view.draw(this.title);
  }

  private step(): void {
    const people = [this.controls.read()];
    if (!this.session) {
      this.title.run.tick++;
      this.view.step(this.title);
      return;
    }
    if (this.screen) return;
    this.session.step(people);
    const { world } = this.session;
    const me = world.heroes[0];
    if (me) this.controls.touch.meter(me.gas, this.tune.gas.supportCost, this.tune.gas.boostCost);
    // every new wave and every ending starts a fresh count
    if (world.run.t === 1) saveBestWave(world.run.bestWave);
  }
}
