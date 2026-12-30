import { playEvents } from '../audio/sounds';
import type { Synth } from '../audio/synth';
import { Music } from '../audio/music';
import { boss as bossAlive } from '../sim/scenes/cheese';
import { PHASE } from '../sim/state';
import { Bot } from '../bot/bot';
import type { GameView } from '../render/gameView';
import type { Inputs } from '../sim/input';
import type { Tuning } from '../sim/tuning';
import { World } from '../sim/world';
import type { Hud } from '../ui/hud';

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
  private slow = 0;

  constructor(
    seed: number,
    room: number,
    seats: Seats,
    tune: Tuning,
    private readonly view: GameView,
    private readonly hud: Hud,
    private readonly synth: Synth,
    spice: number,
  ) {
    this.seats = [0, 1, 2, 3].filter((i) => (seats.heroes[i] ?? -1) >= 0);
    this.world = new World(seed, room, seats.heroes, tune);
    // two or more people at this screen have to stay on it together
    const people = seats.heroes.reduce((n, kind, i) => (kind >= 0 && !seats.robots.includes(i) ? n | (1 << i) : n), 0);
    this.world.run.people = people > 1 ? people : 0;
    this.world.run.spice = spice;
    this.world.run.robots = seats.robots.reduce((n, i) => n | (1 << i), 0);
    for (const seat of seats.robots) this.bots.set(seat, new Bot(seat, seed + seat));
  }

  /** The seats of the people at this screen, in order. */
  get people(): number[] {
    return this.seats.filter((i) => !this.bots.has(i));
  }

  /** `people` holds the buttons of the seats without a robot, in order. */
  step(people: readonly number[]): void {
    const w = this.world;
    // the last hit on the cheese takes its time
    if (w.room.scene === 8 && w.run.part === 3 && !bossAlive(w) && w.run.phase !== PHASE.done && ++this.slow % 3) return;
    const hands = [...people];
    const inputs = [0, 1, 2, 3].map(
      (i) => this.bots.get(i)?.think(w) ?? (this.seats.includes(i) ? hands.shift() : 0) ?? 0,
    ) as unknown as Inputs;
    w.step(inputs);
    for (const e of w.events) {
      this.view.on(e);
      this.hud.on(e, w);
    }
    playEvents(this.synth, w);
    if (w.room.scene) this.music.play(this.synth, w.room.scene);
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
