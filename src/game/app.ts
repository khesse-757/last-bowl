import { loopOf } from '../audio/loops';
import { Music } from '../audio/music';
import { comesNext, firstOf, HOME, ROOFS, scoreOf, isTold } from '../audio/score';
import { Synth } from '../audio/synth';
import { Controls } from '../input/controls';
import { onPads, readPads } from '../input/gamepad';
import { canTouch, glass } from '../input/glass';
import { keyText } from '../input/layouts';
import { GameView } from '../render/gameView';
import { clearOut, PARTNERS, toggle } from '../sim/training';
import { tryAgain } from '../sim/bowls';
import { BTN } from '../sim/input';
import { HOG_AT } from '../sim/scenes/truck';
import { FOE, HERO, PHASE } from '../sim/state';
import { defaultTuning, type Tuning } from '../sim/tuning';
import { ROOMS } from '../sim/rooms';
import type { World } from '../sim/world';
import { debugPanel, savedTuning } from '../ui/debugPanel';
import { button, el } from '../ui/dom';
import { Hud } from '../ui/hud';
import { pauseScreen } from '../ui/menus';
import { poster } from '../ui/poster';
import { Steer } from '../ui/steer';
import { relabel } from '../ui/keycaps';
import { startScreen } from '../ui/start';
import { firstChoices, seated, type Choices, type Seat } from '../ui/choices';
import { crowdSeats, fillCrowd, keepCrowd } from './crowd';
import {
  diplomas,
  saveBelt,
  saveDiploma,
  storyAt,
  ENDING,
  knowsWay,
  learnWay,
  loadSettings,
  loadWaves,
  saveSettings,
  saveStoryAt,
  saveWave,
  type Settings,
} from './settings';
import { Front, type House } from './front';
import { MACHINES, machineOf, type Machine } from './machines';
import { bestDrill, drillMedal, saveDrill, secondsText } from './drills';
import { FOE_NAMES } from '../ui/foes';
import { drillPart, DRILL_AT, heroPart, HERO_AT } from '../sim/scenes/courses';
import { Clock, clocksOf, saveTimes, timeText } from './clock';
import { levelName } from '../ui/sceneSelect';
import { scored, type Results } from './scored';
import { saveScore } from './scores';
import { fillScreen, holdSideways } from './fullscreen';
import { runLoop } from './loop';
import { debugTools, fitPage, guardPage, onSecondFinger, safeArea, safeAreaProbe, titleWorld } from './page';
import { callScreen, PARTNER_KEYS } from '../ui/training';
import { PAYOFF, storyScreen } from '../ui/story';
import { payoffCue, storyCue } from '../audio/stings';
import { canSkipDinner, toFight } from '../sim/scenes/booth';
import { facing, metAs } from '../ui/bossPages';
import type { StinkPage } from '../ui/stinkPages';
import { connectionScreen } from '../ui/connection';
import { overScreen } from '../ui/over';
import { ratingScreen } from '../ui/rating';
import { speakerButton } from '../ui/speaker';
import { vibeCard } from '../ui/vibePicker';
import { atLastBowl, canSkip as canSkipChange, KNOWS } from '../sim/scenes/finale';
import { lastCall } from '../sim/scenes/blue/last';
import { enterRoom, startScene } from '../sim/scenes';
import { OUTRO, outroOver } from '../sim/scenes/outro';
import { resultsScreen, type ResultParts } from '../ui/results';
import { Tally } from './tally';
import { bestFor, crewOf } from './waves';
import { schoolOut, taskOf } from '../sim/scenes/school';
import { pointsAt } from '../ui/lessonBoard';
import { beltScreen, diplomaScreen } from '../ui/diploma';
import { CHAPTERS, FIRST_SCENE, FRESH, SCENE_ROOMS, SCHOOL, STORM } from '../sim/scenes/rooms';
import { Session, type NetGame } from './session';
import type { Evening } from './evening';
import type { Stage } from './eveningParts';
import type { Show } from '../net/talk';
import { readCode } from './codes';
import { sitDown } from './sitDown';
import { wordScreen } from '../ui/together';
import { TitleLife } from './titleLife';

const TOUCH_RAISE = 46;
/** The booth sits above the lobby, so everybody can see who came. */
const BOOTH_RAISE = { tall: 62, low: 92 } as const;
/** A bit more on very short screens, where the Special button would sit on the lane. */
const SHORT_RAISE = 82;

/** One rule for every scene without a fight: Skip is there, and nothing else skips. */
const canSkip = (w: World): boolean =>
  canSkipDinner(w) || canSkipChange(w) || (!!w.room.scene && w.run.phase === PHASE.done && w.run.t > OUTRO.fart);

/** Title, room picker, play and pause. Wires input, sim, picture and sound together. */
export class App {
  private readonly settings: Settings = loadSettings();
  private readonly synth = new Synth();
  private readonly music = new Music(this.synth);
  private readonly tune: Tuning;
  private readonly hud: Hud;
  private readonly controls: Controls;
  private readonly choices: Choices = { ...firstChoices(), room: 2 };
  private readonly pauseButton = button('II', () => this.togglePause(), 'pause');
  /** Only there while something can be skipped. Fight buttons never do it. */
  private readonly skipButton = button('Skip', () => (this.skips = true), 'skip');
  private skips = false;
  private skipHeld = false;
  private readonly probe = safeAreaProbe();
  private readonly debug: ReturnType<typeof debugPanel> | null;
  private readonly link = new URLSearchParams(location.search);
  private session: Session | null = null;
  private title: World;
  /** The booth, while friends arrive. */
  private table: World | null = null;
  private readonly life = new TitleLife();
  private screen: HTMLElement | null = null;
  /** While the game over screen is up: how to go on, how long it has been there, and what was held. */
  private again: (() => void) | null = null;
  private waited = 0;
  /** Somebody pressed a button while the crew was still posing. */
  private hurry = false;
  /** The scene that comes after the results, or after a Sock Storm. */
  private after = 1;
  /** This run has already had its NEW BEST. */
  private toldBest = false;
  /** The record from before this run. Less than nothing until the first wave. */
  private toBeat = -1;
  /** Every menu, and the one to come back to after a game. */
  private readonly front: Front;
  private readonly steer: Steer;
  /** This game moves the story along. Machines, practice and a boss from his page do not. */
  private telling = false;
  /** The machine this game runs on. */
  private machine: Machine | null = null;
  private readonly clock = new Clock();
  /** The screen that is up is the pause screen. */
  private paused = false;
  /** The results are up, and the song of the shop plays. */
  private atHome = false;
  /** What a press on a gamepad does while a picture is up. */
  private confirm: (() => void) | null = null;
  /** The buttons that confirm. A story only listens to Skip. */
  private confirmBy = 0;
  /** In the Back Room: who should come. */
  private caller: HTMLElement | null = null;
  /** True while the next scene loads. */
  private moving = false;
  private was = 0;
  /** Playing together. Nothing of it is loaded, and nothing connects to anything, until somebody opens it. */
  private evening: Evening | null = null;
  private veil: HTMLElement | null = null;
  private skipSince = 0;
  private line: HTMLElement | null = null;
  private lineT = 0;

  static async start(root: HTMLElement): Promise<App> {
    const view = await GameView.create();
    const app = new App(root, view);
    await app.view.enter('menu');
    app.showStart();
    view.fetchRest();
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
    const wantsDebug = this.link.has('debug');
    this.view.wide = this.link.has('wide');
    onPads((gone) => {
      if (gone && !this.evening && this.session && this.session.people.length > 1 && !this.screen) this.togglePause();
      relabel();
    });
    this.tune = wantsDebug ? savedTuning() : defaultTuning();
    this.controls = new Controls(root, () => this.togglePause(), relabel);
    this.hud = new Hud(view, this.controls.guide);
    this.title = titleWorld();
    this.pauseButton.setAttribute('aria-label', 'Pause');
    onSecondFinger(this.pauseButton, () => this.togglePause());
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
    this.front = new Front(this.house());
    this.steer = new Steer(root, {
      deaf: () => !!this.screen && !!this.confirm && this.confirmBy === BTN.skip,
      owned: () => !!this.session && !this.evening,
    });
    this.debug = wantsDebug ? debugPanel(this.tune, { tools: debugTools(() => this.session?.world) }) : null;
    if (this.debug) {
      root.append(this.debug.root);
      Object.assign(window, { bowl: this });
    }
    guardPage(root, {
      resize: () => this.reshape(),
      tapped: () => this.synth.unlock(),
      hidden: () => {
        this.synth.sleep();
        if (this.evening) this.evening.hidden(true);
        else if (this.session && !this.screen) this.togglePause();
      },
      shown: () => {
        this.synth.wake();
        this.evening?.hidden(false);
      },
      left: () => !this.evening && this.session && !this.screen && this.togglePause(),
    });
    addEventListener('keydown', (e) => {
      const w = this.session?.world;
      if (!this.caller || !w || e.repeat) return;
      const kind = PARTNERS[PARTNER_KEYS.indexOf(e.key as never)];
      if (kind !== undefined) toggle(w, kind);
      else if (e.key === '0') clearOut(w);
    });
    // any tap on a menu fills the screen again after another app took it away
    root.addEventListener('click', () => this.screen && fillScreen(!!this.session), { capture: true });
    // size first: the controls are placed around the picture
    this.lay();
    this.applySettings();
  }

  private show(screen: HTMLElement | null): void {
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
    this.caller = playing && this.session?.world.room.practice ? button('Call somebody', () => this.callSomebody(), 'caller') : null;
    if (this.caller) this.root.append(this.caller);
    // in the middle of a fight a button must not lie under the thumb
    this.steer.arrive(!!this.again || !!this.confirm);
  }

  /** The boss somebody came for from his page: losing starts with him again. */
  private meet: { w: World; scene: number; go: () => void } | null = null;

  private showStart(): void {
    const go = () => {
      const code = readCode(location.hash.slice(1));
      if (code.kind === 'room') return void this.together(code.room);
      void (this.link.has('crowd') ? this.play(true) : this.link.has('scenes') ? this.front.levels() : this.front.title());
    };
    this.lay();
    this.show(startScreen(canTouch() ? 'Tap to start' : 'Click or press a key', go));
  }

  /** What the menus may do with the app. */
  private house(): House {
    const { view, settings, choices, tune, controls } = this;
    return {
      sheets: view.sheets,
      guide: controls.guide,
      tune,
      settings,
      choices,
      rates: this.link.has('scenes'),
      show: (screen) => this.show(screen),
      clear: async () => {
        this.session = this.table = this.machine = null;
        this.telling = false;
        this.hud.clear();
        holdSideways(false);
        await view.enter('menu');
        this.lay();
      },
      whole: () => view.whole,
      ready: () => view.ready(),
      speaker: () => this.speaker(),
      changed: (key) => {
        this.applySettings();
        saveSettings(settings);
        if (key === 'farts') this.synth.fart(choices.seats[0]?.hero ?? 0);
        if (key === 'effects') this.synth.tone({ from: 440, seconds: 0.1 });
        if (key === 'music') this.music.sample();
      },
      enough: () => this.music.enough(),
      story: (scene, part) => void this.playScene(scene, part, !this.link.has('scenes')),
      level: (scene, part) => void this.playScene(scene, part),
      machine: (m) => void this.playMachine(m),
      practice: () => void this.practice(),
      learn: () => void this.learn(),
      tricks: () => void this.learn(heroPart(this.choices.seats[0]!.hero)),
      drill: (kind) => void this.learn(drillPart(kind)),
      face: (page) => void this.face(page),
      together: () => void this.together(),
      playing: () => {
        const w = this.session?.world;
        return w ? { hero: w.heroes[w.me]?.kind ?? 0, practice: w.room.practice } : null;
      },
    };
  }

  /** Who comes to the Back Room. The game waits until that is settled. */
  private callSomebody(): void {
    const w = this.session?.world;
    if (!w?.room.practice) return;
    this.show(callScreen(this.view.sheets, w, () => this.show(null)));
    this.paused = true;
  }

  /** You alone in the Back Room. */
  private async practice(): Promise<void> {
    await this.playRoom(0, [this.choices.seats[0]!]);
  }

  /** Six lessons, and dinner after them. Or from `part` on: what only he can do, or a drill. */
  private async learn(part = 0): Promise<void> {
    this.view.diplomas = diplomas();
    await this.playRoom(FIRST_SCENE + SCHOOL - 1, [this.choices.seats[0]!]);
    if (part && this.session) startScene(this.session.world, part);
  }
  /** A course is over. Which one it was says where it began. */
  private passed(s: Session, hero: number): void {
    const { mark, c } = s.world.run;
    if (mark >= DRILL_AT) return this.drilled(s, mark - DRILL_AT, c);
    const back = () => void this.front.training();
    if (mark >= HERO_AT) {
      saveBelt(hero);
      storyCue(this.synth, 4, 2);
      return this.show(
        beltScreen(this.view.sheets, hero, { drills: () => void this.front.drills(), menu: () => void this.front.play(), back }),
      );
    }
    saveDiploma(hero);
    storyCue(this.synth, 4, 2);
    const at = storyAt();
    const ways = {
      dinner: () => void this.playScene(1, 0, true),
      goOn: at > 1 ? { text: `Continue: ${levelName(at)}`, go: () => void this.playScene(at, 0, true) } : undefined,
      menu: () => void this.front.play(),
      back,
    };
    this.show(diplomaScreen(this.view.sheets, hero, ways));
  }

  /** One round is over: how fast, what it earned, and straight into the next one. */
  private drilled(s: Session, n: number, steps: number): void {
    const kind = PARTNERS[n] ?? PARTNERS[0];
    const fresh = saveDrill(kind, steps);
    const after = PARTNERS[(n + 1) % PARTNERS.length] ?? kind;
    const words = {
      title: FOE_NAMES[kind] ?? '',
      small: `Best: ${secondsText(bestDrill(kind))}`,
      big: secondsText(steps),
      medal: drillMedal(kind, steps),
      crew: s.members,
    };
    this.results(
      words,
      [
        { text: 'Again', go: () => void this.learn(drillPart(kind)) },
        { text: 'Next one', go: () => void this.learn(drillPart(after)) },
        { text: 'All drills', go: () => void this.front.drills() },
      ],
      [],
      fresh,
    );
  }

  private async playMachine(m: Machine): Promise<void> {
    if (m.scene) await this.playScene(m.scene);
    else await this.playRoom(m.room ?? 2);
    this.machine = m;
  }

  /** From his page, straight to him. */
  private async face({ kind, scene, part }: StinkPage): Promise<void> {
    if (!scene) return this.learn(drillPart(kind));
    await this.playScene(scene);
    const w = this.session?.world;
    if (!w) return;
    const go = () => {
      startScene(w, part);
      // the Road Hog takes his time on the way to the truck. Not today
      if (kind === FOE.hog) w.run.partT = HOG_AT - 90;
    };
    this.clock.begin(scene, false, true);
    // Blue Moon keeps its own checkpoints
    if (scene < SCENE_ROOMS.length) this.meet = { w, scene, go };
    go();
  }

  /** Starts a scene, or somewhere in the middle of it. `telling`: it is the story, and the story goes on from here. */
  private async playScene(n: number, part = 0, telling = false): Promise<void> {
    await this.playRoom(FIRST_SCENE + n - 1);
    this.telling = telling;
    this.clock.begin(n, telling, part > 0);
    // dinner from the start: where he was stays his until the first level is done
    if (telling && n > 1) saveStoryAt(n);
    if (part && this.session) {
      startScene(this.session.world, part);
      this.view.camera.snap(this.session.world, this.view.view.width, this.view.raise);
    }
    if (n === 1 && this.session) this.showStory(this.session);
  }

  /** Two drawn pictures, then dinner. Skip goes straight to the fight. */
  private showStory(s: Session): void {
    const story = storyScreen(
      (shot, beat) => {
        this.music.duck(0.6, 1.2);
        storyCue(this.synth, shot, beat);
      },
      (skipped) => {
        if (this.session !== s) return;
        this.confirm = null;
        if (skipped) toFight(s.world);
        this.show(null);
        this.evening?.show(null);
        s.opened();
      },
      undefined,
      this.askSkip(),
    );
    this.stories = story;
    this.show(story.root);
    onSecondFinger(story.button, this.askSkip() ?? story.skip);
    this.waited = 0;
    this.confirm = this.askSkip() ?? story.skip;
    this.confirmBy = BTN.skip;
  }

  /** Dinner, at last, and somebody across the water. */
  private showPayoff(s: Session, then: () => void): void {
    learnWay(ENDING);
    if (this.telling) saveStoryAt(0);
    const story = storyScreen(
      (shot, beat) => {
        this.music.duck(0.6, 1.2);
        payoffCue(this.synth, shot, beat);
      },
      () => {
        if (this.session !== s) return;
        this.confirm = null;
        then();
      },
      PAYOFF,
      this.askSkip(),
    );
    this.stories = story;
    this.show(story.root);
    onSecondFinger(story.button, this.askSkip() ?? story.skip);
    this.waited = 0;
    this.confirm = this.askSkip() ?? story.skip;
    this.confirmBy = BTN.skip;
  }

  /** The pictures that are up, for when everybody has voted them away. */
  private stories: { skip: () => void; button: HTMLElement } | null = null;
  private askSkip(): (() => void) | undefined {
    const { evening } = this;
    return evening ? () => evening.skip() : undefined;
  }

  /** The scene is over and the picture is shut: how was it, and on, or first the results of a chapter. */
  private sceneDone(): void {
    const s = this.session;
    const scene = s?.world.room.scene;
    if (!s || !scene || this.moving || this.screen) return;
    if (machineOf(scene)) return this.showResults(s, this.after, scene);
    this.clock.keep(this.telling);
    const chapter = CHAPTERS.find((c) => c.to === scene);
    const results = () => this.showResults(s, scene + 1);
    const on = () =>
      scene === SCENE_ROOMS.length
        ? (this.evening?.show('payoff'), this.showPayoff(s, results))
        : chapter
          ? results()
          : void this.goTo(s, scene + 1);
    // the real game never stops to ask: the crew runs right on into the next place
    if (!this.link.has('scenes') || this.evening) return on();
    this.show(ratingScreen(scene, s.crew, scene === SCENE_ROOMS.length, on));
  }

  /** Whoever has seen the ending may skip its changes. */
  private seenIt(s: Session, scene: number): void {
    if (scene === SCENE_ROOMS.length && knowsWay(ENDING)) s.world.run.firsts |= 1 << KNOWS;
  }

  private leave(): void {
    if (this.evening) return this.evening.home();
    this.front.home();
  }

  /** The same crew, with everything it has, in the next room. */
  private async goTo(s: Session, scene: number): Promise<void> {
    // the pictures take a moment to load, and this is asked again every frame until they are there
    this.moving = true;
    const at = FIRST_SCENE + scene - 1;
    const room = ROOMS[at];
    this.view.leave(s.world);
    await this.view.enter(room?.place ?? 'street', room?.scene).finally(() => (this.moving = false));
    if (this.session !== s) return;
    this.hud.clear();
    if (machineOf(scene) || CHAPTERS.some((c) => c.from === scene)) s.tally = new Tally();
    enterRoom(s.world, at);
    if (scene <= SCENE_ROOMS.length) this.clock.enter(scene);
    if (this.telling && scene <= SCENE_ROOMS.length) saveStoryAt(scene);
    this.evening?.went(s.world);
    this.seenIt(s, scene);
    this.hurry = false;
    this.view.camera.snap(s.world, this.view.view.width, this.view.raise);
    this.view.travel(s.world);
    this.show(null);
  }

  /** Between two scenes. Whoever has seen this way before may skip it. */
  private walk(s: Session, skip: boolean): void {
    const scene = s.world.room.scene ?? 0;
    this.skipButton.textContent = 'Skip';
    this.skipButton.hidden = !knowsWay(scene);
    if (!s.walk() && !(skip && knowsWay(scene))) return;
    this.skipButton.hidden = true;
    this.view.arrive();
    learnWay(scene);
    this.hud.walked = true;
    this.evening?.arrived();
    s.opened();
  }

  /** `next` is the scene that comes after it. A bonus room has the same screen, and the story goes on where it was. */
  private showResults(s: Session, next: number, bonus = 0): void {
    this.after = next;
    const n = CHAPTERS.findIndex((c) => c.to === next - 1);
    const chapter = CHAPTERS[n];
    const last = next > SCENE_ROOMS.length;
    const again = () => void (bonus ? this.goTo(s, bonus) : this.playScene(chapter?.from ?? 1, 0, this.telling));
    const w = s.world;
    const words = {
      title: bonus ? '' : (chapter?.name ?? ''),
      small: last ? 'The end. For now.' : `Chapter ${n + 1} of ${CHAPTERS.length}`,
      crew: s.members,
      ...(bonus ? scored(machineOf(bonus)!, w) : { times: this.clock.times(chapter?.from ?? 1, chapter?.to ?? 8, s.members.length) }),
    };
    this.evening?.show('results', words);
    const { machine } = this;
    if (bonus && machine)
      return this.results(words, [
        { text: 'Again', go: () => void this.playMachine(machine) },
        { text: 'Other machines', go: () => void this.front.arcade() },
      ]);
    // ordered at the booth and not after a chapter
    if (bonus && this.evening && !next)
      return this.results(words, [
        { text: 'Again', go: again },
        { text: 'To the booth', go: () => this.evening?.home() },
      ]);
    this.results(words, [
      { text: last ? 'Done' : 'Next', go: () => void (last ? this.leave() : this.goTo(s, next)) },
      ...(this.evening ? [{ text: 'To the booth', go: () => this.evening?.home() }] : [{ text: 'Play again', go: again }]),
      ...(bonus
        ? []
        : [
            { text: 'Sock Storm', go: () => void this.goTo(s, STORM) },
            { text: 'Clear the Air', go: () => void this.goTo(s, FRESH) },
          ]),
    ]);
  }
  /** The same numbers and the same awards on every device. Only the host has ways on. */
  private results(words: Results, ways: ResultParts['ways'], aside: ResultParts['ways'] = [], faster = false): void {
    // every device keeps its own list
    const fresh = faster || (!!words.machine && saveScore(words.machine, words.score ?? 0, words.crew.map((c) => c.kind))); // prettier-ignore
    const records = words.times ? saveTimes(words.times) : [];
    if (fresh || records.length) storyCue(this.synth, 4, 2);
    const { root, press } = resultsScreen({
      ...words,
      fresh,
      clocks: words.times ? clocksOf(words.times, records) : undefined,
      sheets: this.view.sheets,
      tick: () => this.synth.tone({ wave: 'triangle', from: 660, to: 880, seconds: 0.06, gain: 0.2 }),
      ways,
      aside,
    });
    this.show(root);
    this.atHome = true;
    this.waited = 0;
    this.confirm = press;
    this.confirmBy = ~(BTN.left | BTN.right | BTN.down);
    this.controls.enable(true);
  }

  /** No bowls left. */
  private gameOver(): void {
    const s = this.session;
    if (!s) return;
    const again = () => {
      tryAgain(s.world);
      // from a page about a boss it is always him
      if (this.meet?.w === s.world && this.meet.scene === s.world.room.scene) this.meet.go();
      s.opened();
      this.view.camera.snap(s.world, this.view.view.width, this.view.raise);
      this.toldBest = false;
      this.toBeat = -1;
      this.show(null);
    };
    const leave = () => this.leave();
    this.waited = 0;
    this.again = again;
    this.show(
      overScreen(
        s.world,
        this.view.sheets,
        { best: bestFor(loadWaves(), crewOf(s.world)), ever: loadWaves().all, fresh: this.toldBest },
        again,
        leave,
      ),
    );
  }

  /** `crowd` skips every menu and goes straight into the fullest street there is. */
  private async play(crowd = false): Promise<void> {
    if (crowd) crowdSeats(this.choices);
    await this.playRoom(this.choices.room, undefined, crowd);
  }

  private async playRoom(room: number, seats: readonly Seat[] = this.choices.seats, crowd = false): Promise<void> {
    this.machine = null;
    this.telling = false;
    await this.view.enter(ROOMS[room]?.place ?? ROOMS[room]?.name ?? 'street', ROOMS[room]?.scene);
    holdSideways(true);
    const seed = Math.floor(performance.now() * 1000) >>> 0;
    this.hud.clear();
    this.session = new Session(
      seed,
      room,
      seated(seats),
      this.tune,
      this.view,
      this.hud,
      this.synth,
      this.music,
      this.settings.spice,
      this.settings.aimHelp,
    );
    this.session.clock = this.clock;
    this.toldBest = this.hurry = false;
    this.toBeat = -1;
    this.controls.deal(this.session.people.length);
    this.lay();
    this.view.camera.snap(this.session.world, this.view.view.width, this.view.raise);
    this.seenIt(this.session, ROOMS[room]?.scene ?? 0);
    if (ROOMS[room]?.scene) this.session.opened();
    else if (!crowd)
      this.hud.say(ROOMS[room]?.title ?? '', keyText(this.controls.guide, 'Press {jump} again in the air, and then once more.'), 2.6);
    if (crowd) fillCrowd(this.session.world);
    this.show(null);
  }

  /** Somebody walked to a button with the keyboard. Space then belongs to that button and is not a jump. */
  private onButton(): boolean {
    return this.steer.aims || !!this.screen?.querySelector('button:focus-visible');
  }

  private togglePause(fresh = true): void {
    if (this.evening) return this.session && !this.screen ? this.evening.pause(true) : undefined;
    if (!this.session) return;
    // closing the pictures would be a skip, and only Skip skips
    if (this.confirm && this.confirmBy === BTN.skip) return;
    const { run } = this.session.world;
    // the card after a scene has its own way on. Closing it would leave everybody standing there
    if (this.screen && !this.paused && (run.phase === PHASE.over || (run.phase === PHASE.done && !!this.screen))) return;
    // a page has its own way back, to Pause or to school. Any other card waits for an answer
    if (this.screen && !this.paused) return this.screen.querySelector<HTMLElement>('button.back')?.click();
    if (this.screen) return this.show(null);
    if (fresh) this.steer.forget('Paused');
    const again = () => (this.show(null), this.togglePause(false));
    this.show(pauseScreen(this.controls.guide, () => this.padNews(), () => this.show(null), () => this.front.how(again), () => this.front.crew(again), () => this.front.settings(again), () => this.leave(), this.speaker(), this.session?.world.room.practice ? () => this.callSomebody() : undefined)); // prettier-ignore
    this.paused = true;
  }

  /** Whose gamepad went away, for the pause screen. */
  private padNews(): string {
    const people = this.session?.people ?? [];
    const gone = this.controls.lost().map((n) => (people[n] ?? n) + 1);
    return gone.length ? `Player ${gone.join(' and ')} lost a gamepad. Connect one to go on.` : '';
  }

  private applySettings(): void {
    const { shake, reduceFlash, effects, farts, keys, music, sound } = this.settings;
    this.view.shakeScale = shake;
    this.view.cast.reduceFlash = reduceFlash;
    this.synth.volumes(effects, farts);
    this.synth.mute(!sound);
    this.music.loud = music;
    this.music.vibe = this.settings.vibe;
    this.controls.layout = keys;
    this.session?.aimHelp(this.settings.aimHelp);
    this.placeTouch();
  }

  /** On the main screen and in Pause: all sound off, or back to where the sliders are. */
  private speaker(): HTMLElement {
    return speakerButton(
      () => this.settings.sound,
      () => {
        this.settings.sound = !this.settings.sound;
        this.applySettings();
        saveSettings(this.settings);
      },
      (done) =>
        vibeCard(
          this.settings.vibe,
          (vibe) => {
            // whoever picks music wants to hear it
            Object.assign(this.settings, { vibe, sound: true });
            this.applySettings();
            saveSettings(this.settings);
          },
          () => (this.music.enough(), done()),
        ),
    );
  }

  /** Every step, whatever is on the screen: which song this moment wants, and which one comes after it. */
  private listen(): void {
    const w = this.session?.world;
    // behind a menu that somebody opened in the middle of a game
    this.music.low(!!w && !!this.screen && !this.again && !this.confirm);
    const story = !!this.confirm && this.confirmBy === BTN.skip;
    const between = !!this.view.travels && !this.view.halfway;
    this.music.hush(!!w && !this.atHome && (story || between || isTold(w)));
    if (!w) return this.music.play(this.front.inArcade ? ROOFS : HOME);
    if (this.atHome) return this.music.play(HOME, this.after <= SCENE_ROOMS.length ? firstOf(this.after) : null);
    // on the way to the next scene the new song starts halfway
    if (between) return;
    const cue = scoreOf(w);
    this.music.play(cue, comesNext(w, cue.place), loopOf(w));
  }

  private placeTouch(): void {
    this.controls.touch.place(glass.width, glass.height, safeArea(this.probe), this.settings, this.hud.portrait());
  }

  /** The page changed: a toolbar slid away, or the phone was turned. Play goes on. */
  private reshape(): void {
    if (!this.fit()) return;
    // a thumb that was down is now somewhere else
    this.controls.touch.clear();
    this.resize();
  }
  /** Only a game asks for a turned phone. Every menu is made for both ways. */
  private fit(): boolean {
    this.root.classList.toggle('playing', !!this.session || !!this.table);
    return fitPage(this.root, this.probe, !!this.session);
  }
  private lay(): void {
    this.fit();
    this.resize();
  }

  private resize(): void {
    this.view.resize(glass.width, glass.height);
    this.view.raise =
      this.session && canTouch()
        ? glass.height < 340
          ? SHORT_RAISE
          : TOUCH_RAISE
        : this.table
          ? glass.height < 460
            ? BOOTH_RAISE.low
            : BOOTH_RAISE.tall
          : 0;
    this.hud.resize();
    const { x, y, scale, resolution } = this.view.view;
    const inset = safeArea(this.probe);
    const world = (css: number, bar: number) => Math.max(0, Math.ceil((css * resolution - bar) / scale));
    this.hud.inset = { left: world(inset.left, x), right: world(inset.right, x), top: world(inset.top, y) };
    this.placeTouch();
    this.view.camera.snap(this.session?.world ?? this.table ?? this.title, this.view.view.width, this.view.raise);
  }

  private draw(): void {
    if (this.session) this.session.draw();
    else this.view.draw(this.table ?? this.title);
  }

  private step(): void {
    this.listen();
    const people = this.controls.read();
    // also behind a screen, so a press that closed one is not a new press after it
    const held = people.some((bits) => bits & BTN.skip);
    const pressed = held && !this.skipHeld;
    this.skipHeld = held;
    // a story only listens to Skip
    if ((this.screen || this.veil) && !(this.confirm && this.confirmBy === BTN.skip))
      this.steer.pads(readPads().reduce((all, p) => all | p.bits, 0));
    if (this.evening) return this.stepTogether(this.evening, people, held, pressed);
    if (!this.session) {
      this.life.step(this.title);
      this.view.step(this.title);
      return;
    }
    if (this.again && this.session.world.run.phase === PHASE.over) {
      // a fresh press of Jump or Smash is as good as the button
      const now = people.reduce((all, bits) => all | bits, 0) & (BTN.jump | BTN.smash);
      if (++this.waited > 60 && now & ~this.was && !this.onButton()) this.again();
      this.was = now;
      return;
    }
    if (this.confirm && this.screen) {
      const now = people.reduce((all, bits) => all | bits, 0) & this.confirmBy;
      if (++this.waited > 20 && now & ~this.was && !this.onButton()) this.confirm();
      this.was = now;
      return;
    }
    if (this.screen) return;
    const skip = this.skips || pressed;
    this.skips = false;
    if (this.view.travels) return this.walk(this.session, skip);
    this.session.step(people.map((bits) => (skip ? bits | BTN.skip : bits & ~BTN.skip)));
    this.skipButton.hidden = !canSkip(this.session.world);
    if (this.link.has('crowd')) keepCrowd(this.session.world);
    this.afterStep(this.session, skip);
  }

  /** What a step means for the buttons, the records and the next screen. */
  private afterStep(s: Session, skip: boolean): void {
    const { world } = s;
    const host = !this.evening || !!this.evening.host;
    const boss = world.run.tick % 30 ? -1 : facing(world);
    if (boss >= 0) learnWay(metAs(boss));
    const me = world.heroes[world.me];
    const last = atLastBowl(world);
    // his part is done, now it is up to his friends
    const letGo = last && !!((world.run.b >> world.me) & 1);
    this.controls.touch.works(
      world.room.school
        ? (taskOf(world)?.hands ?? 0)
        : world.room.scene === FRESH
          ? BTN.jump | BTN.smash
          : last
            ? world.run.a || letGo
              ? 0
              : BTN.special
            : ~0,
    );
    this.controls.touch.call(lastCall(world) && !letGo);
    const level = world.room.scene ?? 0;
    const timed = level > 0 && level <= SCENE_ROOMS.length && (this.settings.clock || world.run.phase === PHASE.done);
    this.hud.times = timed ? [timeText(this.clock.lap(level), true), this.clock.total ? timeText(this.clock.total) : ''] : null;
    this.controls.touch.point(world.room.school ? pointsAt(world) : 0);
    if (world.room.school && me && schoolOut(world)) return this.passed(this.session!, me.kind);
    if (me) this.controls.touch.meter(me.gas, this.tune.gas.supportCost, this.tune.gas.boostCost, me.special);
    if (!host) return;
    if (world.run.phase === PHASE.done) {
      // once everybody posed and said his line, anybody in a hurry may skip the way out
      if (world.run.t > OUTRO.fart && skip) this.hurry = true;
      return outroOver(world) || this.hurry ? this.sceneDone() : undefined;
    }
    if (world.run.phase === PHASE.over && world.run.t === 50) return this.evening ? this.overTogether(true) : this.gameOver();
    // every new wave and every ending starts a fresh count
    if (world.run.t !== 1 || world.room.scene) return;
    const crew = crewOf(world);
    if (this.toBeat < 0) this.toBeat = bestFor(loadWaves(), crew);
    // the first run ever has nothing to beat
    const best = saveWave(world.run.bestWave, crew);
    if (this.evening && world.run.bestWave) this.evening.host?.best(world.run.bestWave, crew);
    if (!best || !this.toBeat || world.run.bestWave <= this.toBeat || this.toldBest) return;
    this.toldBest = true;
    this.hud.big.record(`Wave ${world.run.wave}`);
    storyCue(this.synth, 4, 2);
  }

  // ---- playing together

  private async together(code?: string): Promise<void> {
    this.session = null;
    this.hud.clear();
    this.show(el('section', 'screen shade', '', el('p', 'note', 'One moment')));
    try {
      const { Evening } = await import('./evening');
      const evening = (this.evening = new Evening(this.stage()));
      addEventListener('pagehide', () => evening.closing(), { once: true });
    } catch {
      // no internet, or a newer version is online and this one's files are gone
      return this.show(wordScreen('That did not load', 'Check your internet, then open the page again.', [{ text: 'Refresh', go: () => location.reload() }])); // prettier-ignore
    }
    if (code) return void this.evening.joinIt(code);
    this.evening.menu();
  }

  /** What an evening may do with the app. */
  private stage(): Stage {
    return {
      sheets: this.view.sheets,
      show: (screen) => this.show(screen),
      veil: (screen) => {
        this.veil?.remove();
        this.veil = screen;
        if (screen) this.root.append(screen);
        if (screen) this.steer.arrive(true);
      },
      title: () => {
        this.evening = null;
        this.line?.remove();
        this.line = null;
        void this.front.title();
      },
      secret: (what) => {
        this.evening = null;
        if (what.kind === 'survival') this.front.machine(MACHINES[0]!);
        else void this.front.levels();
      },
      booth: async (world) => {
        this.session = null;
        this.table = world;
        this.hud.clear();
        holdSideways(false);
        await this.view.enter(ROOMS[FIRST_SCENE]?.place ?? 'kitchen', 1);
        this.lay();
      },
      play: async (net, room, part, crew, made) => {
        this.after = 0;
        const at = ROOMS[room];
        const seed = Math.floor(performance.now() * 1000) >>> 0;
        const s = new Session(seed, room, crew, this.tune, this.view, this.hud, this.synth, this.music, crew.spice, this.settings.aimHelp, { ...net, world: crew.from }); // prettier-ignore
        // the game of a host who is gone goes on right where it was, unless the last bowl was gone already
        if (crew.from && s.world.run.phase === PHASE.over) tryAgain(s.world);
        else if (part) startScene(s.world, part);
        this.clock.begin(at?.scene ?? 1, false, part > 0 || !!crew.from);
        made(s.world);
        await this.view.enter(at?.place ?? at?.name ?? 'street', at?.scene);
        // he left while it was loading
        if (!this.evening || this.evening.host !== net.host) return;
        this.begin(s);
        this.seenIt(s, at?.scene ?? 0);
      },
      follow: (net, room, how) => this.follow(net, room, how),
      present: (show) => this.present(show),
      skipped: () => this.skipped(),
      again: () => {
        const s = this.session;
        if (!s || s.world.run.phase !== PHASE.over) return;
        tryAgain(s.world);
        this.evening?.show(null);
        this.toldBest = false;
        this.toBeat = -1;
        this.show(null);
      },
      arrives: (seat, hero) => {
        const w = this.session?.world;
        if (w) sitDown(w, seat, hero);
      },
      best: (wave, crew) => {
        if (saveWave(wave, crew)) this.hud.big.record(`Wave ${wave}`);
      },
      note: (text) => this.session && this.hud.say('', text, 2.4, '#8affb0', true),
      sound: (what, hero) => (what === 'farts' ? this.synth.fart(hero) : this.sits(hero)),
      settings: (back) => this.front.settings(back),
      test: (back) => this.show(connectionScreen(() => import('../net/checkup').then(({ checkup }) => checkup()), back)),
      hero: () => this.choices.seats[0]?.hero ?? HERO.jarl,
    };
  }
  /** A cushion, and something only he sounds like. */
  private sits(hero: number): void {
    this.synth.hiss({ from: 700, to: 160, seconds: 0.12, gain: 0.3 });
    this.synth.fart(hero, 0.8);
  }

  private begin(s: Session): void {
    this.table = null;
    this.hud.clear();
    this.session = s;
    s.clock = this.clock;
    this.toldBest = this.hurry = false;
    this.toBeat = -1;
    this.controls.deal(s.people.length);
    holdSideways(true);
    this.show(null);
    this.lay();
    if (s.world.room.scene) s.opened();
  }

  /** A guest goes where the host is, and waits at the door until he has seen it once. */
  private async follow(net: NetGame, room: number, how: 'new' | 'walk'): Promise<void> {
    const at = ROOMS[room];
    const old = how === 'walk' ? this.session : null;
    if (old) this.view.leave(old.world);
    await this.view.enter(at?.place ?? at?.name ?? 'street', at?.scene);
    // the host may be somewhere else by now, or back at the table
    const stale = () => !this.evening || !net.guest || this.evening.net.guest !== net.guest;
    while (!stale() && !net.guest?.last) await new Promise((go) => setTimeout(go, 30));
    if (stale()) return;
    net.guest?.wait();
    // his own clock, next to the one of the host. Whoever comes late has no total
    if (!old) this.clock.begin(at?.scene ?? 1, false, (net.guest?.last?.tick ?? 0) > 600);
    else if ((at?.scene ?? 99) <= SCENE_ROOMS.length) this.clock.enter(at?.scene ?? 1);
    if (!old) return this.begin(new Session(0, room, { heroes: [], robots: [] }, this.tune, this.view, this.hud, this.synth, this.music, 1, true, net)); // prettier-ignore
    old.follow(net);
    this.hud.clear();
    this.view.camera.snap(old.world, this.view.view.width, this.view.raise);
    this.view.travel(old.world);
    this.show(null);
  }

  /** The host put a picture up. */
  private present(show: Show): void {
    const s = this.session;
    if (!s) return;
    if (show.what === 'over') return this.overTogether(false);
    if (show.what === 'results') return this.results(show.data as Results, [], [{ text: 'Leave', go: () => this.evening?.leave() }]);
    if (show.what === 'story') this.showStory(s);
    else this.showPayoff(s, () => undefined);
  }

  /** No bowls left. The game behind it waits for one press, whoever it comes from. */
  private overTogether(host: boolean): void {
    const s = this.session;
    if (!s || !this.evening) return;
    if (host) this.evening.show('over');
    this.waited = 0;
    this.again = () => this.evening?.again();
    const waves = loadWaves();
    this.show(overScreen(s.world, this.view.sheets, { best: bestFor(waves, crewOf(s.world)), ever: waves.all, fresh: this.toldBest }, () => this.evening?.again(), () => (host ? this.evening?.home() : this.evening?.leave()))); // prettier-ignore
  }

  /** Everybody has pressed Skip. */
  private skipped(): void {
    const s = this.session;
    if (!s) return;
    if (this.confirm && this.confirmBy === BTN.skip) this.stories?.skip();
    else if (this.evening?.host) this.skips = true;
  }

  private stepTogether(e: Evening, people: readonly number[], held: boolean, pressed: boolean): void {
    e.tick();
    if (this.evening !== e) return;
    this.netLine(e);
    const s = this.session;
    if (!s) {
      const w = this.table ?? this.title;
      if (!this.table) this.life.step(w);
      this.view.step(w);
      return;
    }
    const all = people.reduce((n, bits) => n | bits, 0);
    const fresh = all & ~this.was;
    this.was = all;
    if (this.view.travels) {
      this.walk(s, this.skips || pressed);
      this.skips = false;
      return;
    }
    if (this.confirm && this.screen) {
      if (++this.waited > 20 && fresh & this.confirmBy && !this.onButton()) this.confirm();
      if (this.confirmBy === BTN.skip) this.countSkips(e, this.stories?.button);
      return this.holdsSkip(e, held);
    }
    if (this.again && ++this.waited > 60 && fresh & (BTN.jump | BTN.smash) && !this.onButton()) this.again();
    if (!e.runs) return;
    // a press of mine is a vote. What all of us want comes back as `skips`, and only the host's game listens to it
    const skip = this.skips && !!e.host;
    const taps = pressed || (this.skips && !e.host);
    this.skips = false;
    if (taps && canSkip(s.world)) e.skip();
    this.holdsSkip(e, held);
    const busy = !!this.screen;
    s.step(people.map((bits) => (busy ? 0 : bits & ~BTN.skip) | (skip ? BTN.skip : 0)));
    this.skipButton.hidden = busy || !canSkip(s.world);
    this.countSkips(e, this.skipButton);
    this.afterStep(s, skip);
  }
  /** Behind `?net` and `?debug`: how the connection is doing. */
  private netLine(e: Evening): void {
    if (!this.link.has('net') && !this.link.has('debug')) return;
    this.line ??= this.root.appendChild(el('p', 'net-line'));
    if (++this.lineT % 20 === 0) this.line.textContent = e.stats;
  }

  /** How many want to skip this. */
  private countSkips(e: Evening, on?: HTMLElement): void {
    const [have, need] = e.state?.skip ?? [0, 0];
    const text = have ? `Skip ${have}/${need}` : 'Skip';
    if (on && on.textContent !== text) on.textContent = text;
  }
  /** The host can skip alone, if he means it: two seconds. */
  private holdsSkip(e: Evening, held: boolean): void {
    this.skipSince = held || this.root.querySelector('button.skip:active') ? this.skipSince + 1 : 0;
    if (this.skipSince === 120) e.host?.vote(e.host.me, true);
  }
}
