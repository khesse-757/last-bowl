import { playEvents } from '../audio/sounds';
import type { Synth } from '../audio/synth';
import type { Music } from '../audio/music';
import type { Clock } from './clock';
import { NOTHING, Tally, type Line } from './tally';
import { Bot } from '../bot/bot';
import type { GameView } from '../render/gameView';
import type { Guest } from '../net/guest';
import type { HostRoom } from '../net/hostRoom';
import { APART } from '../sim/bowls';
import { BTN, type Inputs } from '../sim/input';
import type { Tuning } from '../sim/tuning';
import { World } from '../sim/world';
import type { Hud } from '../ui/hud';

/** The last hit, at a third of the speed, for a bit over a second. */
const SLOW = 72;

export interface Seats {
  /** Hero kind per seat, or -1. */
  heroes: readonly number[];
  /** Seats played by a robot. */
  robots: readonly number[];
}

/** Playing together. The host has a room full of guests, a guest has somebody else's game. */
export interface NetGame {
  readonly host?: HostRoom;
  readonly guest?: Guest;
  /** Seats of the people at this screen. */
  readonly seats: readonly number[];
  /** The game of a host who is gone. Without it a new one begins. */
  readonly world?: World;
}

/** One visit to a room: a world, who sits where, and everything that listens to its events. */
export class Session {
  private readonly own: World | null;
  private readonly bots = new Map<number, Bot>();
  private readonly seats: readonly number[];
  /** Steps of slow motion left. */
  private slow = 0;
  /** Everything the results screen wants to know. A chapter starts a new one. */
  tally = new Tally();
  /** Who counts the time, if anybody does. */
  clock: Clock | null = null;

  constructor(
    seed: number,
    room: number,
    seats: Seats,
    tune: Tuning,
    private readonly view: GameView,
    private readonly hud: Hud,
    private readonly synth: Synth,
    private readonly music: Music,
    spice: number,
    aimHelp: boolean,
    /** Null when somebody plays alone, or everybody at one screen. */
    private net: NetGame | null = null,
  ) {
    if (net?.guest) {
      this.seats = [0, 1, 2, 3];
      this.own = null;
      return;
    }
    this.seats = [0, 1, 2, 3].filter((i) => (seats.heroes[i] ?? -1) >= 0);
    this.own = net?.world ?? new World(seed, room, seats.heroes, tune);
    // two or more people at this screen have to stay on it together
    const people = seats.heroes.reduce((n, kind, i) => (kind >= 0 && !seats.robots.includes(i) ? n | (1 << i) : n), 0);
    this.world.run.people = people > 1 ? people : 0;
    if (net) this.world.mine = net.seats.reduce((n, i) => n | (1 << i), 0);
    this.world.run.spice = spice;
    this.world.run.robots = seats.robots.reduce((n, i) => n | (1 << i), 0);
    for (const seat of seats.robots) this.bots.set(seat, new Bot(seat, seed + seat));
    this.aimHelp(aimHelp);
  }

  get world(): World {
    return this.own ?? this.net!.guest!.show;
  }
  /** A guest in the next place: the same session, with a new game to look at. */
  follow(net: NetGame): void {
    this.net = net;
  }

  /** On or off for the people here. Robots always have it. */
  aimHelp(on: boolean): void {
    if (!this.own) return;
    const mask = this.people.reduce((n, i) => n | (1 << i), 0);
    this.world.run.aim = on ? 15 : 15 & ~mask;
  }

  /** The seats of the people at this screen, in order. */
  get people(): number[] {
    return this.net ? [...this.net.seats] : this.seats.filter((i) => !this.bots.has(i));
  }

  /** On the way to the next scene the world waits. True when they are there. */
  walk(): boolean {
    return this.view.walk();
  }

  /** `people` holds the buttons of the seats without a robot, in order. */
  step(people: readonly number[]): void {
    const w = this.world;
    this.hud.curtain(w);
    // the last hit of a scene takes its time
    if (this.slow > 0 && --this.slow % 3) return;
    if (this.net) this.stepNet(this.net, people);
    else {
      const hands = [...people];
      const inputs = [0, 1, 2, 3].map(
        (i) => this.bots.get(i)?.think(w) ?? (this.seats.includes(i) ? hands.shift() : 0) ?? 0,
      ) as unknown as Inputs;
      w.step(inputs);
    }
    this.tally.step(w);
    this.clock?.step(w);
    for (const e of w.events) {
      if (e.type === 'lasthit') this.slow = SLOW;
      this.view.on(e, w);
      this.hud.on(e, w);
    }
    playEvents(this.synth, w);
    this.music.hear(w.events);
    this.buzz();
    this.view.step(w);
    this.hud.step(this.world);
  }

  /** The host plays for everybody, a guest only for himself. */
  private stepNet({ host, guest, seats }: NetGame, people: readonly number[]): void {
    if (guest) return guest.step(seats.map((_, n) => people[n] ?? 0));
    const w = this.world;
    const game = host!.game!;
    // friends come and go, and robots fill in for them
    const { robots } = host!;
    w.run.robots = robots.reduce((n, i) => n | (1 << i), APART);
    w.run.people = host!.pairs;
    const here = [0, 0, 0, 0];
    for (const i of robots) here[i] = (this.bots.get(i) ?? this.hire(i)).think(w);
    seats.forEach((seat, n) => (here[seat] = people[n] ?? 0));
    const inputs = game.inputs(here).map((bits, i) => (robots.includes(i) ? here[i]! : seats.includes(i) ? bits : bits & ~BTN.skip));
    w.step(inputs as unknown as Inputs);
    game.tell();
  }
  private hire(seat: number): Bot {
    const bot = new Bot(seat, seat + 77);
    this.bots.set(seat, bot);
    return bot;
  }
  /** Robots at work right now. */
  private robot(i: number): boolean {
    return this.net ? !!this.net.host?.robots.includes(i) : this.bots.has(i);
  }

  /** The first words of a scene, which it said before anybody was listening. */
  opened(): void {
    for (const e of this.world.events) this.hud.on(e, this.world);
  }

  draw(): void {
    this.view.draw(this.world);
    this.hud.draw(this.world);
  }

  /** Everybody in the crew with what he did, for the results. */
  get members(): { kind: number; robot: boolean; line: Line }[] {
    return this.seated.map((i) => ({
      kind: this.world.heroes[i]?.kind ?? 0,
      robot: this.robot(i),
      line: this.tally.lines[i] ?? NOTHING,
    }));
  }

  /** Somebody can sit down in the middle of a game. */
  private get seated(): readonly number[] {
    return this.net ? [0, 1, 2, 3].filter((i) => this.world.heroes[i]?.on) : this.seats;
  }

  /** Who plays, for the rating card: J, S, I or C, and a small r for a robot. */
  get crew(): string {
    return this.seats.map((i) => 'JSIC'[this.world.heroes[i]?.kind ?? 0] + (this.bots.has(i) ? 'r' : '')).join(' ');
  }

  /** Android phones can buzz. iPhones ignore this. */
  private buzz(): void {
    if (!('vibrate' in navigator)) return;
    let ms = 0;
    for (const e of this.world.events) {
      if (e.who !== this.world.me) continue;
      if (e.type === 'boost') ms = Math.max(ms, 22);
      else if (e.type === 'hurt' || (e.type === 'hit' && e.n >= 20)) ms = Math.max(ms, 30);
      else if (e.type === 'ready') ms = Math.max(ms, 40);
      else if (e.type === 'finish') ms = Math.max(ms, 70);
      else if (e.type === 'bigone') ms = 90;
    }
    if (ms) navigator.vibrate(ms);
  }
}
