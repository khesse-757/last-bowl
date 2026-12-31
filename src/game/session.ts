import { playEvents } from '../audio/sounds';
import type { Synth } from '../audio/synth';
import { Music, songOf } from '../audio/music';
import { blows } from '../sim/scenes/blue/blows';
import { riding } from '../sim/scenes/bikers';
import { NOTHING, Tally, type Line } from './tally';
import { Bot } from '../bot/bot';
import { PHASE } from '../sim/state';
import type { GameView } from '../render/gameView';
import type { Inputs } from '../sim/input';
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

/** One visit to a room: a world, who sits where, and everything that listens to its events. */
export class Session {
  readonly world: World;
  private readonly bots = new Map<number, Bot>();
  private readonly seats: readonly number[];
  private readonly music = new Music();
  /** Steps of slow motion left. */
  private slow = 0;
  /** Everything the results screen wants to know. A chapter starts a new one. */
  tally = new Tally();

  constructor(
    seed: number,
    room: number,
    seats: Seats,
    tune: Tuning,
    private readonly view: GameView,
    private readonly hud: Hud,
    private readonly synth: Synth,
    spice: number,
    aimHelp: boolean,
  ) {
    this.seats = [0, 1, 2, 3].filter((i) => (seats.heroes[i] ?? -1) >= 0);
    this.world = new World(seed, room, seats.heroes, tune);
    // two or more people at this screen have to stay on it together
    const people = seats.heroes.reduce((n, kind, i) => (kind >= 0 && !seats.robots.includes(i) ? n | (1 << i) : n), 0);
    this.world.run.people = people > 1 ? people : 0;
    this.world.run.spice = spice;
    this.world.run.robots = seats.robots.reduce((n, i) => n | (1 << i), 0);
    for (const seat of seats.robots) this.bots.set(seat, new Bot(seat, seed + seat));
    this.aimHelp(aimHelp);
  }

  /** On or off for the people here. Robots always have it. */
  aimHelp(on: boolean): void {
    const mask = this.people.reduce((n, i) => n | (1 << i), 0);
    this.world.run.aim = on ? 15 : 15 & ~mask;
  }

  /** The seats of the people at this screen, in order. */
  get people(): number[] {
    return this.seats.filter((i) => !this.bots.has(i));
  }

  /** On the way to the next scene the world waits. The new song starts halfway, on its own beat. True when they are there. */
  walk(): boolean {
    if (this.view.halfway) this.music.play(this.synth, this.world.room.scene ?? 0);
    return this.view.walk();
  }

  /** `people` holds the buttons of the seats without a robot, in order. */
  step(people: readonly number[]): void {
    const w = this.world;
    this.hud.curtain(w);
    // the last hit of a scene takes its time
    if (this.slow > 0 && --this.slow % 3) return;
    const hands = [...people];
    const inputs = [0, 1, 2, 3].map(
      (i) => this.bots.get(i)?.think(w) ?? (this.seats.includes(i) ? hands.shift() : 0) ?? 0,
    ) as unknown as Inputs;
    w.step(inputs);
    this.tally.step(w);
    for (const e of w.events) {
      if (e.type === 'lasthit') this.slow = SLOW;
      this.view.on(e);
      this.hud.on(e, w);
    }
    playEvents(this.synth, w);
    // a beat of quiet when it is over
    if (w.room.scene && w.run.phase !== PHASE.done) this.music.play(this.synth, songOf(w.room.scene, w.run.part, riding(w)), blows(w));
    this.buzz();
    this.view.step(w);
    this.hud.step(this.world);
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
    return this.seats.map((i) => ({
      kind: this.world.heroes[i]?.kind ?? 0,
      robot: this.bots.has(i),
      line: this.tally.lines[i] ?? NOTHING,
    }));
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
      if (e.who !== 0) continue;
      if (e.type === 'boost') ms = Math.max(ms, 22);
      else if (e.type === 'hurt' || (e.type === 'hit' && e.n >= 20)) ms = Math.max(ms, 30);
      else if (e.type === 'ready') ms = Math.max(ms, 40);
      else if (e.type === 'finish') ms = Math.max(ms, 70);
      else if (e.type === 'bigone') ms = 90;
    }
    if (ms) navigator.vibrate(ms);
  }
}
