import { playEvents } from '../audio/sounds';
import type { Synth } from '../audio/synth';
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

  constructor(
    seed: number,
    room: number,
    seats: Seats,
    tune: Tuning,
    private readonly view: GameView,
    private readonly hud: Hud,
    private readonly synth: Synth,
  ) {
    this.world = new World(seed, room, seats.heroes, tune);
    for (const seat of seats.robots) this.bots.set(seat, new Bot(seat, seed + seat));
  }

  /** `people` holds the buttons of seats without a robot. */
  step(people: readonly number[]): void {
    const w = this.world;
    const inputs = [0, 1, 2, 3].map((i) => this.bots.get(i)?.think(w) ?? people[i] ?? 0) as unknown as Inputs;
    w.step(inputs);
    for (const e of w.events) {
      this.view.on(e);
      this.hud.on(e, w);
    }
    playEvents(this.synth, w);
    this.buzz();
    this.view.step(w);
    this.hud.step();
  }

  draw(): void {
    this.view.draw(this.world);
    this.hud.draw(this.world);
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
