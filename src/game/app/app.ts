import { Music } from '../../audio/music';
import { Synth } from '../../audio/synth';
import { Controls } from '../../input/controls';
import { onPads } from '../../input/gamepad';
import { canTouch } from '../../input/glass';
import { GameView } from '../../render/gameView';
import { clearOut, PARTNERS, toggle } from '../../sim/training';
import { BTN } from '../../sim/input';
import { defaultTuning, type Tuning } from '../../sim/tuning';
import type { World } from '../../sim/world';
import { debugPanel, savedTuning } from '../../ui/debugPanel';
import { button } from '../../ui/dom';
import { Hud } from '../../ui/hud';
import { poster } from '../../ui/poster';
import { Steer } from '../../ui/steer';
import { relabel } from '../../ui/keycaps';
import { startScreen } from '../../ui/start';
import { firstChoices, type Choices } from '../../ui/choices';
import { loadSettings, type Settings } from '../settings';
import { draw, lay, reshape } from './picture';
import { step } from './steps';
import { withWays } from './tools';
import { Front } from '../front';
import type { Machine } from '../machines';
import { Clock } from '../clock';
import { fillScreen } from '../fullscreen';
import { runLoop } from '../loop';
import { debugTools, guardPage, onSecondFinger, safeAreaProbe, titleWorld } from '../page';
import { PARTNER_KEYS } from '../../ui/training';
import { Session } from '../session';
import type { Evening } from '../evening';
import { readCode } from '../codes';
import { TitleLife } from '../titleLife';
import { house } from './house';
import { applySettings } from './sound';
import { play } from './plays';
import { callSomebody, togglePause } from './pause';
import { together } from './table';

/** Title, room picker, play and pause. Holds everything together. What it does is in the files next to it. */
export class App {
  readonly settings: Settings = loadSettings();
  readonly synth = new Synth();
  readonly music = new Music(this.synth);
  readonly tune: Tuning;
  readonly hud: Hud;
  readonly controls: Controls;
  readonly choices: Choices = { ...firstChoices(), room: 2 };
  readonly pauseButton = button('II', () => togglePause(this), 'pause');
  /** Only there while something can be skipped. Fight buttons never do it. */
  readonly skipButton = button('Skip', () => (this.skips = true), 'skip');
  skips = false;
  skipHeld = false;
  readonly probe = safeAreaProbe();
  readonly debug: ReturnType<typeof debugPanel> | null;
  readonly link = new URLSearchParams(location.search);
  session: Session | null = null;
  title: World;
  /** The booth, while friends arrive. */
  table: World | null = null;
  readonly life = new TitleLife();
  screen: HTMLElement | null = null;
  /** While the game over screen is up: how to go on, how long it has been there, and what was held. */
  again: (() => void) | null = null;
  waited = 0;
  /** Somebody pressed a button while the crew was still posing. */
  hurry = false;
  /** The scene that comes after the results, or after a Sock Storm. */
  after = 1;
  /** This run has already had its NEW BEST. */
  toldBest = false;
  /** The record from before this run. Less than nothing until the first wave. */
  toBeat = -1;
  /** Every menu, and the one to come back to after a game. */
  readonly front: Front;
  readonly steer: Steer;
  /** This game moves the story along. Machines, practice and a boss from his page do not. */
  telling = false;
  /** The machine this game runs on. */
  machine: Machine | null = null;
  readonly clock = new Clock();
  /** The screen that is up is the pause screen. */
  paused = false;
  /** The results are up, and the song of the shop plays. */
  atHome = false;
  /** What a press on a gamepad does while a picture is up. */
  confirm: (() => void) | null = null;
  /** The buttons that confirm. A story only listens to Skip. */
  confirmBy = 0;
  /** In the Back Room: who should come. */
  caller: HTMLElement | null = null;
  /** True while the next scene loads. */
  moving = false;
  was = 0;
  /** Playing together. Nothing of it is loaded, and nothing connects to anything, until somebody opens it. */
  evening: Evening | null = null;
  veil: HTMLElement | null = null;
  skipSince = 0;
  line: HTMLElement | null = null;
  lineT = 0;
  /** Somebody has tapped the first screen. */
  begun = false;
  /** What the page's buttons looked like when somebody last measured them. */
  takes = '';

  static async start(root: HTMLElement): Promise<App> {
    const view = await GameView.create();
    const app = new App(root, view);
    await app.view.enter('menu');
    app.showStart();
    view.fetchRest();
    runLoop({
      step: () => step(app),
      draw: () => draw(app),
      frame: (ms) => view.auto.frame(ms) && app.debug && (app.debug.stats.textContent = view.stats),
    });
    return app;
  }

  private constructor(
    readonly root: HTMLElement,
    readonly view: GameView,
  ) {
    const wantsDebug = this.link.has('debug');
    this.view.wide = this.link.has('wide');
    onPads((gone) => {
      if (gone && !this.evening && this.session && this.session.people.length > 1 && !this.screen) togglePause(this);
      relabel();
    });
    this.tune = wantsDebug ? savedTuning() : defaultTuning();
    this.controls = new Controls(root, () => togglePause(this), relabel);
    this.hud = new Hud(view, this.controls.guide);
    this.title = titleWorld();
    this.pauseButton.setAttribute('aria-label', 'Pause');
    onSecondFinger(this.pauseButton, () => togglePause(this));
    this.skipButton.hidden = true;
    onSecondFinger(this.skipButton, () => (this.skips = true));
    root.replaceChildren(
      view.canvas,
      poster(view.sheets),
      this.hud.canvas,
      this.controls.touch.root,
      this.pauseButton,
      this.skipButton,
      this.probe,
    );
    this.front = new Front(house(this));
    this.steer = new Steer(root, {
      deaf: () => !!this.screen && !!this.confirm && this.confirmBy === BTN.skip,
      owned: () => !!this.session && !this.evening,
    });
    this.debug = wantsDebug ? debugPanel(this.tune, { tools: debugTools(() => this.session?.world) }) : null;
    if (this.debug) {
      root.append(this.debug.root);
      Object.assign(window, { bowl: withWays(this) });
    }
    guardPage(root, {
      resize: () => reshape(this),
      tapped: () => this.synth.unlock(),
      hidden: () => {
        this.synth.sleep();
        if (this.evening) this.evening.hidden(true);
        else if (this.session && !this.screen) togglePause(this);
      },
      shown: () => {
        this.synth.wake();
        this.evening?.hidden(false);
      },
      left: () => !this.evening && this.session && !this.screen && togglePause(this),
    });
    addEventListener('keydown', (e) => {
      const w = this.session?.world;
      if (!this.caller || !w || e.repeat) return;
      const kind = PARTNERS[PARTNER_KEYS.indexOf(e.key as never)];
      if (kind !== undefined) toggle(w, kind);
      else if (e.key === '0') clearOut(w);
    });
    // any tap on a menu fills the screen again after another app took it away
    root.addEventListener('click', () => this.screen && fillScreen(!!this.session || this.settings.sideways), { capture: true });
    // size first: the controls are placed around the picture
    lay(this);
    applySettings(this);
  }

  show(screen: HTMLElement | null): void {
    this.screen?.remove();
    if (!screen) this.again = this.confirm = null;
    this.screen = screen;
    this.paused = this.atHome = false;
    if (screen) this.root.append(screen);
    this.skips = false;
    const playing = !!this.session && !screen;
    // out of bowls, Jump and Smash still work
    this.controls.enable(playing || !!this.again || !!this.confirm);
    this.controls.touch.root.classList.toggle('on', !!this.session && canTouch());
    this.pauseButton.hidden = !playing;
    this.skipButton.hidden = true;
    this.caller?.remove();
    this.caller = playing && this.session?.world.room.practice ? button('Call somebody', () => callSomebody(this), 'caller') : null;
    if (this.caller) this.root.append(this.caller);
    // in the middle of a fight a button must not lie under the thumb
    this.steer.arrive(!!this.again || !!this.confirm);
  }

  /** The boss somebody came for from his page: losing starts with him again. */
  meet: { w: World; scene: number; go: () => void } | null = null;

  showStart(): void {
    const go = (high: number) => {
      this.begun = true;
      const code = readCode(location.hash.slice(1));
      if (code.kind === 'room') return void together(this, code.room);
      void (this.link.has('crowd') ? play(this, true) : this.link.has('scenes') ? this.front.levels() : this.front.title(high));
    };
    lay(this);
    this.show(startScreen(this.controls.guide, go));
  }

  /** The pictures that are up, for when everybody has voted them away. */
  stories: { skip: () => void; button: HTMLElement } | null = null;
}
