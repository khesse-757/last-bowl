import type { Guide } from '../input/layouts';
import type { Sheet } from '../render/sheet';
import type { Tuning } from '../sim/tuning';
import { arcadeScreen } from '../ui/arcade';
import type { Choices } from '../ui/choices';
import { copyButton } from '../ui/rating';
import { drillsScreen } from '../ui/drills';
import { howToScreen } from '../ui/howTo';
import { meetTop } from '../ui/meet';
import { settingsScreen, spiceRow, startPage } from '../ui/pickers';
import { levelName, sceneSelect } from '../ui/sceneSelect';
import { become, crewPicker } from '../ui/seats';
import { showcaseScreen } from '../ui/showcase';
import { stinkScreen } from '../ui/stink';
import type { StinkPage } from '../ui/stinkPages';
import { titleScreen } from '../ui/title';
import { wordScreen } from '../ui/together';
import { trainingScreen } from '../ui/school';
import type { Machine } from './machines';
import { MACHINES } from './machines';
import { belts, diplomas, saveSettings, storyAt, type Settings } from './settings';
import { bestEver, bestScore } from './scores';

/** What the menus need from the app. */
export interface House {
  sheets: Readonly<Record<string, Sheet>>;
  guide: Guide;
  tune: Tuning;
  settings: Settings;
  choices: Choices;
  /** `?scenes` is on: every scene asks how fun it was. */
  rates: boolean;
  show: (screen: HTMLElement) => void;
  /** No game and no table any more, the shop is behind the menu. */
  clear: () => Promise<void>;
  /** All pictures are here. */
  whole: () => boolean;
  ready: () => Promise<void>;
  speaker: () => HTMLElement;
  changed: (key: keyof Settings) => void;
  enough: () => void;
  story: (scene: number, part?: number) => void;
  /** One level out of the list. It does not move the story. */
  level: (scene: number, part?: number) => void;
  machine: (m: Machine) => void;
  practice: () => void;
  learn: () => void;
  /** What only your hero can do. */
  tricks: () => void;
  drill: (kind: number) => void;
  face: (page: StinkPage) => void;
  together: () => void;
  /** Who is in the middle of a game, if anybody. */
  playing: () => { hero: number; practice: boolean } | null;
}

/** Every menu before a game, and the way from one to the next. `home` is where somebody comes back to after a game. */
export class Front {
  home: () => void = () => void this.title();
  /** The corner with the machines has a song of its own. */
  inArcade = false;

  constructor(private readonly house: House) {}

  /** `from`: how high the sign of the first screen was. The board rolls out of it. */
  async title(from = 0): Promise<void> {
    const { house } = this;
    this.inArcade = false;
    this.home = () => void this.title();
    await house.clear();
    const ways = {
      play: () => void this.play(),
      training: () => void this.training(),
      arcade: () => void this.arcade(),
      together: house.together,
      meet: () => this.crew(() => void this.title(), true),
      settings: () => this.settings(() => void this.title()),
    };
    house.show(titleScreen(ways, house.speaker(), from));
  }

  private spice(): HTMLElement {
    const { settings } = this.house;
    return spiceRow(settings.spice, (v) => {
      settings.spice = v;
      saveSettings(settings);
    });
  }

  /** The story: who plays, and on from where it was. */
  async play(): Promise<void> {
    const { house } = this;
    await house.clear();
    this.home = () => void this.play();
    const at = storyAt();
    const ways = [
      ...(at > 1 ? [{ text: `Continue: ${levelName(at)}`, go: () => house.story(at) }] : []),
      { text: at > 1 ? 'From the start' : 'Start', go: () => house.story(1) },
      { text: 'Level Select', go: () => void this.levels(), plain: true },
    ];
    house.show(startPage({ title: 'Play', seats: house.choices.seats, sheets: house.sheets, spice: this.spice(), ways, back: () => void this.title() })); // prettier-ignore
  }

  async levels(): Promise<void> {
    const { house } = this;
    await house.clear();
    this.home = () => void this.levels();
    house.show(sceneSelect(storyAt(), house.level, () => void this.play(), house.rates ? copyButton() : undefined));
  }

  async arcade(): Promise<void> {
    const { house } = this;
    await house.clear();
    this.inArcade = true;
    this.home = () => void this.arcade();
    house.show(arcadeScreen(MACHINES, house.sheets, bestEver, (m) => this.machine(m), () => void this.title())); // prettier-ignore
  }

  machine(m: Machine): void {
    const { house } = this;
    this.inArcade = true;
    this.home = () => this.machine(m);
    const crewNote = () => {
      const heroes = house.choices.seats.filter((s) => s.who !== 'off').map((s) => s.hero);
      const best = heroes.length > 1 ? bestScore(m.id, heroes) : 0;
      return best ? `Best as a crew of ${heroes.length}: ${m.says(best)}` : '';
    };
    void house.clear().then(() =>
      house.show(
        startPage({
          title: m.title,
          words: m.words,
          seats: house.choices.seats,
          sheets: house.sheets,
          spice: this.spice(),
          note: (hero) => {
            const best = bestScore(m.id, [hero]);
            return best ? `Best: ${m.says(best)}` : '';
          },
          crewNote,
          ways: [{ text: 'Play', go: () => house.machine(m) }],
          back: () => void this.arcade(),
        }),
      ),
    );
  }

  async training(): Promise<void> {
    const { house } = this;
    await house.clear();
    this.home = () => void this.training();
    const note = (hero: number) => ((belts() >> hero) & 1 ? 'Has his belt' : (diplomas() >> hero) & 1 ? 'Diploma' : '');
    const { root } = crewPicker(house.choices.seats, house.sheets, { solo: true, note });
    house.show(
      trainingScreen(root, {
        learn: house.learn,
        hero: house.tricks,
        drills: () => void this.drills(),
        free: house.practice,
        how: () => this.how(() => void this.training()),
        back: () => void this.title(),
      }),
    );
  }

  async drills(): Promise<void> {
    const { house } = this;
    await house.clear();
    this.home = () => void this.drills();
    if (!this.whole(() => void this.drills())) return;
    house.show(drillsScreen(house.sheets, house.drill, () => void this.training()));
  }

  /** Pages full of pictures wait until all of them are here, and say so. */
  private whole(then: () => void, back = () => this.home()): boolean {
    const { house } = this;
    if (house.whole()) return true;
    const wait = wordScreen('One moment', 'The rest of the boys are still in the kitchen.', [{ text: 'Back', go: back }], true);
    house.show(wait);
    void house.ready().then(() => wait.isConnected && then());
    return false;
  }

  /** `both`: with the Stink on the other tab. In the middle of a run it is only the crew. */
  crew(back: () => void, both = false): void {
    if (!this.whole(() => this.crew(back, both), back)) return;
    const { house } = this;
    const now = house.playing();
    const tryIt = (hero: number) => {
      become(house.choices.seats, hero);
      if (!now) this.home = () => this.crew(() => void this.title(), true);
      house.practice();
    };
    house.show(
      showcaseScreen({
        sheets: house.sheets,
        tune: house.tune,
        guide: house.guide,
        hero: now?.hero ?? house.choices.seats[0]?.hero ?? 0,
        tryIt,
        top: meetTop('crew', back, both ? () => this.stink() : undefined),
        midRun: !!now && !now.practice,
      }),
    );
  }

  /** Everybody who wants your dinner. */
  stink(first = 0): void {
    if (!this.whole(() => this.stink(first))) return;
    const { house } = this;
    const back = () => void this.title();
    const tryIt = (page: StinkPage) => {
      this.home = () => void house.clear().then(() => this.stink(first));
      house.face(page);
    };
    house.show(stinkScreen({ sheets: house.sheets, tryIt, top: meetTop('stink', back, () => this.crew(back, true)), first })); // prettier-ignore
  }

  how(back: () => void): void {
    if (!this.whole(() => this.how(back), back)) return;
    this.house.show(howToScreen(this.house.sheets, this.house.guide, back));
  }

  settings(back: () => void): void {
    const { house } = this;
    house.show(settingsScreen(house.settings, house.changed, () => (house.enough(), back())));
  }
}
