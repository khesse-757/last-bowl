import { BTN, type Inputs } from '../src/sim/input';
import { hurtHero } from '../src/sim/combat';
import { Rng } from '../src/sim/rng';
import { HERO, type EventType } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

export const KITCHEN = 0;
export const ROOFTOP = 1;
export const STREET = 2;
export { BTN };

export function world(room = KITCHEN, players: number[] = [HERO.jarl], seed = 7): World {
  return new World(seed, room, players, defaultTuning());
}

/** The street with nobody on it and nobody coming. */
export function quiet(w: World): World {
  Object.assign(w.run, { phase: 1, t: -30000 });
  w.foes = [];
  return w;
}

/** Holds the same buttons for some steps and returns every event type that fired. */
export function hold(w: World, bits: number, count: number, others: [number, number, number] = [0, 0, 0]): EventType[] {
  const seen: EventType[] = [];
  for (let i = 0; i < count; i++) {
    w.step([bits, ...others]);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
}

/** Button mashing that is the same every time: each player changes buttons every few steps. */
export function mash(seed: number): () => Inputs {
  const rng = new Rng(seed);
  const now = [0, 0, 0, 0];
  const left = [0, 0, 0, 0];
  return () => {
    for (let i = 0; i < 4; i++) {
      if ((left[i] as number)-- > 0) continue;
      left[i] = rng.int(2, 26);
      now[i] = rng.int(0, 1023);
    }
    return [now[0], now[1], now[2], now[3]] as unknown as Inputs;
  };
}

/** No single hit takes a healthy hero down any more, so tests that need him on the floor wear him out first. */
export function knockDown(w: World, i: number, dir: number): void {
  const h = w.heroes[i];
  if (h) h.hp = 1;
  hurtHero(w, i, 50, dir);
}
