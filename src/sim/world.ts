import { atLastBowl } from './scenes/finale';
import { learned } from './scenes/school';
import { outroInputs } from './scenes/outro';
import { fullBowls } from './bowls';
import { stepMissiles } from './missiles';
import { stepDirector, startRoom } from './director';
import { stepFeast } from './emotes';
import { stepFoe } from './enemies';
import { FogHoles } from './fog';
import { GasField } from './gas';
import { gasBites } from './gasRules';
import { newHero, stepHero } from './hero';
import { onlyGas, onlySpecial, type Inputs } from './input';
import { stepLinks } from './links';
import { stepPickups } from './pickups';
import { Rng } from './rng';
import { FLOOR, ROOMS, type Room } from './rooms';
import { stepShots } from './shots';
import { settle } from './snapshot';
import {
  ACT,
  PHASE,
  SPICE,
  type EventType,
  type Foe,
  type Hero,
  type Missile,
  type Pickup,
  type Run,
  type Shot,
  type SimEvent,
  type Zone,
} from './state';
import type { Tuning } from './tuning';
import { stepZones } from './zones';

export const FOG_SPAN = 960;

/** The whole game as plain data. Same seed and inputs, same result. */
export class World {
  readonly rng: Rng;
  readonly gas: GasField;
  readonly fog = new FogHoles(FOG_SPAN, 270);
  readonly heroes: Hero[];
  foes: Foe[] = [];
  missiles: Missile[] = [];
  shots: Shot[] = [];
  zones: Zone[] = [];
  pickups: Pickup[] = [];
  run: Run;
  /** What happened during the last step. Not part of a snapshot. */
  events: SimEvent[] = [];
  /** Debug only: heroes take no damage. */
  safeMode = false;
  /** Playing together: this is a device's guess of what the host will say. Nobody dies of a guess, and old clouds stay where they are. */
  guess: 0 | 1 | 2 = 0;
  /** Who sits at this screen, one bit each, when everybody has their own. */
  mine = 0;

  /** `players` holds a hero kind for each of the four slots, or -1 for an empty seat. */
  constructor(
    seed: number,
    room: number,
    players: readonly number[],
    readonly tune: Tuning,
  ) {
    this.rng = new Rng(seed);
    this.gas = new GasField(this.rng);
    this.heroes = [0, 1, 2, 3].map((i) => newHero(players[i] ?? -1, tune));
    this.run = {
      tick: 0,
      room,
      phase: 0,
      t: 0,
      wave: 0,
      spawned: 0,
      spawnT: 0,
      picked: 0,
      kills: 0,
      made: 1,
      bestWave: 0,
      linkMask: 0,
      people: 0,
      linkT: 0,
      bigT: 0,
      robots: 0,
      aim: 15,
      bowls: tune.bowls.start,
      cakes: 0,
      spice: SPICE.spicy,
      mark: 0,
      last: 0,
      firsts: 0,
      part: 0,
      partT: 0,
      a: 0,
      b: 0,
      c: 0,
      d: 0,
      g0: 0,
      g1: 0,
      g2: 0,
      g3: 0,
    };
    this.run.bowls = fullBowls(this);
    startRoom(this);
  }

  get room(): Room {
    return ROOMS[this.run.room] as Room;
  }

  /** The people this picture is for, one bit each. */
  get screen(): number {
    return this.mine || this.run.people & 15 || 1;
  }

  /** The first of them: whose card is never in the way, and who the screen shakes for. */
  get me(): number {
    return 31 - Math.clz32(this.screen & -this.screen);
  }

  /** Players in the run, standing or not. */
  get crew(): number {
    return this.heroes.reduce((n, h) => n + h.on, 0);
  }

  id(): number {
    this.run.made = (this.run.made % 65000) + 1;
    return this.run.made;
  }

  emit(type: EventType, x: number, y: number, who = -1, n = 0, dir = 0): void {
    this.events.push({ type, x, y, who, n, dir });
  }

  step(given: Inputs): void {
    const inputs =
      this.room.scene && this.run.phase === PHASE.done
        ? outroInputs(this)
        : this.room.school
          ? learned(this, given)
          : this.room.onlyGas
            ? onlyGas(given)
            : atLastBowl(this)
              ? onlySpecial(given)
              : given;
    this.events = [];
    this.run.tick++;
    const pressed = inputs.map((bits, i) => bits & ~(this.heroes[i]?.held ?? 0));
    // out of bowls: the picture holds still until somebody wants to go again
    if (this.run.phase === PHASE.over) {
      this.heroes.forEach((h, i) => (h.held = inputs[i] ?? 0));
      return stepDirector(this, pressed);
    }
    this.heroes.forEach((h, i) => h.on && stepHero(this, i, inputs[i] ?? 0));
    stepLinks(this);
    stepFeast(this);
    for (const f of [...this.foes]) stepFoe(this, f);
    stepShots(this);
    stepMissiles(this);
    stepZones(this);
    stepPickups(this);
    // going over old steps again must not move the clouds again
    if (this.guess < 2) {
      this.gas.step(FLOOR);
      gasBites(this);
      this.fog.step(this.gas.puffs);
    }
    stepDirector(this, pressed);
    settle(this);
  }

  /** The nearest hero still on his feet. */
  nearestHero(x: number, y: number): number {
    let best = -1;
    let far = Infinity;
    this.heroes.forEach((h, i) => {
      if (!h.on || h.act === ACT.down) return;
      const d = Math.abs(h.x - x) + Math.abs(h.y - y) * 0.7;
      if (d < far) [best, far] = [i, d];
    });
    return best;
  }
}
