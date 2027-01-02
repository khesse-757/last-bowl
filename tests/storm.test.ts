import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { spawnFoe } from '../src/sim/enemies';
import { hurtHero } from '../src/sim/combat';
import { enterRoom } from '../src/sim/scenes';
import { FIRST_SCENE, STORM as ROOM } from '../src/sim/scenes/rooms';
import { GONGS, SOCK, STORM, STORM_TIME, stageOf, timesOf } from '../src/sim/scenes/storm';
import { ACT, FOE, MODE, PHASE, type EventType } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { world } from './helpers';

const AT = FIRST_SCENE + ROOM - 1;
const storm = (crew: number[], seed = 7): World => world(AT, crew, seed);
/** Runs on with nobody pressing anything, and nobody getting hurt. */
function wait(w: World, steps: number, safe = true): EventType[] {
  const seen: EventType[] = [];
  w.safeMode = safe;
  for (let n = 0; n < steps; n++) {
    w.step([0, 0, 0, 0]);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
}
const floor = (w: World, i: number): void => {
  w.heroes[i]!.safe = 0;
  w.heroes[i]!.hp = 0.1;
  hurtHero(w, i, 20, 1);
};

describe('a Sock Storm has something to lose', () => {
  it('alone: going down ends it, the score stands, there is no big bang and no life is gone', () => {
    const w = storm([0]);
    wait(w, 200);
    w.safeMode = false;
    Object.assign(w.run, { a: 23, d: 840 });
    const bowls = w.run.bowls;
    floor(w, 0);
    const seen = wait(w, 400, false);
    expect(seen).toContain('stormout');
    expect(seen).not.toContain('laundry');
    expect(w.run.part).toBe(STORM.lost);
    expect(w.run.phase).toBe(PHASE.done);
    expect(w.run.d).toBe(840);
    expect(w.run.bowls).toBe(bowls);
    expect(w.heroes[0]!.act).not.toBe(ACT.down);
  });

  it('with friends: one down is not the end, a friend picks him up as often as it takes, everybody down is the end', () => {
    const w = storm([0, 1]);
    wait(w, 60);
    for (let round = 0; round < 2; round++) {
      w.safeMode = false;
      floor(w, 0);
      w.foes = [];
      expect(w.heroes[0]!.act).toBe(ACT.down);
      for (let n = 0; n < 200 && w.heroes[0]!.act === ACT.down; n++) {
        w.foes = [];
        Object.assign(w.heroes[1]!, { x: w.heroes[0]!.x + 8, y: w.heroes[0]!.y });
        w.step([0, 0, 0, 0]);
      }
      expect(w.heroes[0]!.act).not.toBe(ACT.down);
      expect(w.run.part).toBe(STORM.on);
      wait(w, 120);
    }
    w.safeMode = false;
    floor(w, 0);
    w.step([0, 0, 0, 0]);
    expect(w.run.part).toBe(STORM.on);
    floor(w, 1);
    w.step([0, 0, 0, 0]);
    w.step([0, 0, 0, 0]);
    expect(w.run.part).toBe(STORM.lost);
  });

  it('with friends: nobody gets up by himself, however long he waits', () => {
    const w = storm([0, 1]);
    floor(w, 0);
    w.heroes[1]!.x = 600;
    for (let n = 0; n < 900; n++) {
      w.heroes[1]!.hp = 90;
      w.step([0, 0, 0, 0]);
    }
    expect(w.heroes[0]!.act).toBe(ACT.down);
  });

  it.each([[[0]], [[0, 2]]])('living to the end pays double, after sixty seconds: %j', (crew) => {
    const w = storm(crew);
    wait(w, STORM_TIME - 1);
    expect(w.run.part).toBe(STORM.on);
    w.run.d = 500;
    w.foes = [];
    const seen = wait(w, 2);
    expect(seen).toContain('laundry');
    expect(w.run.d).toBe(1000);
    wait(w, 300);
    expect(w.run.phase).toBe(PHASE.done);
  });
});

describe('the dangers of a Sock Storm', () => {
  it('a hit breaks the combo, and the combo multiplies every hit', () => {
    const w = storm([0]);
    Object.assign(w.run, { a: 30, b: 90, d: 0 });
    expect([timesOf(0), timesOf(10), timesOf(30), timesOf(500)]).toEqual([1, 2, 4, 10]);
    w.heroes[0]!.safe = 0;
    w.foes = [];
    w.step([0, 0, 0, 0]);
    expect(w.run.a).toBe(30);
    const f = spawnFoe(w, FOE.sock, w.heroes[0]!.x, w.heroes[0]!.y);
    Object.assign(f, { mode: MODE.act, t: 1, vx: 0.1, vy: -0.5, grounded: 0, tag: SOCK.red, rest: w.heroes[0]!.x });
    const seen: string[] = [];
    for (let n = 0; n < 30; n++) {
      w.step([0, 0, 0, 0]);
      seen.push(...w.events.map((e) => e.type));
    }
    expect(seen).toContain('broke');
    expect(w.run.a).toBeLessThan(5);
  });

  it('a gong every fifteen seconds and one for the last ten, each with something new', () => {
    const w = storm([0]);
    const gongs: number[] = [];
    const first: Record<string, number> = {};
    w.safeMode = true;
    while (!w.run.part) {
      w.step([0, 0, 0, 0]);
      if (w.events.some((e) => e.type === 'gong')) gongs.push(w.run.partT);
      if (w.foes.some((f) => f.tag === SOCK.red && f.kind === FOE.sock)) first.red ??= stageOf(w);
      if (w.foes.some((f) => f.kind === FOE.can)) first.can ??= stageOf(w);
      // they do not pile up on somebody who only stands there
      if (!w.run.part) expect(w.foes.length).toBeLessThan(24);
    }
    expect(gongs).toEqual([...GONGS]);
    expect(first).toEqual({ red: 1, can: 2 });
  });

  it('a red one shows where it lands for long enough to walk away, and is dizzy after that', () => {
    const w = storm([0]);
    w.foes = [];
    w.run.partT = 1000;
    const f = Object.assign(spawnFoe(w, FOE.sock, 200, 40), { tag: SOCK.red, mode: MODE.warn, t: 0 });
    let fixed = -1;
    for (let n = 0; n < 110 && (f.mode as number) !== MODE.dazed; n++) {
      w.foes = [f];
      w.step([0, 0, 0, 0]);
      if (f.mode === MODE.warn) fixed = f.rest;
      if (f.mode === MODE.warn && f.t > w.tune.storm.aims) w.heroes[0]!.x = f.rest + 60;
    }
    expect(f.mode).toBe(MODE.dazed);
    expect(Math.abs(f.x - fixed)).toBeLessThan(9);
    expect(w.heroes[0]!.hurtT).toBe(0);
    expect(w.tune.storm.winds - w.tune.storm.aims + w.tune.storm.falls).toBeGreaterThan(35);
  });

  it('the golden one runs into the thick of it, pays by the combo, and never hurts', () => {
    const w = storm([0]);
    w.foes = [];
    for (let n = 0; n < 6; n++) Object.assign(spawnFoe(w, FOE.sock, 520 + n * 4, 234), { mode: MODE.dazed });
    const gold = Object.assign(spawnFoe(w, FOE.sock, 20, 234), { tag: SOCK.gold, hp: 1, max: 1, rest: 0 });
    w.safeMode = true;
    for (let n = 0; n < 260; n++) {
      w.foes = w.foes
        .filter((f) => f === gold || f.mode === MODE.dazed)
        .map((f, k) => (f === gold ? f : Object.assign(f, { x: 520 + k, t: 0 })));
      w.step([0, 0, 0, 0]);
    }
    expect(gold.x).toBeGreaterThan(380);
    expect(gold.mode).toBe(MODE.calm);
  });
});

describe('a Sock Storm in the story', () => {
  it('costs no life either way and the crew goes on healthy', () => {
    const w = storm([1, 3]);
    const { bowls } = w.run;
    floor(w, 0);
    floor(w, 1);
    wait(w, 300, false);
    expect(w.run.bowls).toBe(bowls);
    enterRoom(w, FIRST_SCENE + 3);
    for (const i of [0, 1]) expect(w.heroes[i]!.hp).toBeGreaterThan(50);
  });

  it.each([0, 1, 2, 3])('robot %i alone makes it to the end about half of the time on Spicy', (kind) => {
    let won = 0;
    const games = 24;
    for (let s = 0; s < games; s++) {
      const w = storm([kind], 300 + s);
      const bot = new Bot(0, s * 7 + 2);
      while (!w.run.part && w.run.tick < STORM_TIME + 400) w.step([bot.think(w), 0, 0, 0]);
      if (w.run.part === STORM.won) won++;
      expect(w.run.d).toBeGreaterThan(0);
    }
    expect(won / games).toBeGreaterThan(0.25);
    expect(won / games).toBeLessThan(0.8);
  });
});
