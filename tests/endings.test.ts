import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { awards, COMBO_GAP, NOTHING, PRIZES, Tally } from '../src/game/tally';
import { bestFor, readWaves, record } from '../src/game/waves';
import { hitFoe } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import type { Inputs } from '../src/sim/input';
import { ROOMS } from '../src/sim/rooms';
import { farOf } from '../src/sim/scenes';
import { finish } from '../src/sim/scenes/kit';
import { doorOf, leaveAt, outroOver } from '../src/sim/scenes/outro';
import { CHAPTERS, FIRST_SCENE, SCENE_ROOMS, STORM } from '../src/sim/scenes/rooms';
import { STORM_TIME } from '../src/sim/scenes/storm';
import { ACT, FOE, PHASE, ZONE } from '../src/sim/state';
import { pressed, REST, rolled, ROLLED } from '../src/ui/results';
import { hold, world } from './helpers';

const enter = (scene: number, crew: number[]) => world(FIRST_SCENE + scene - 1, crew);

describe('the end of a scene', () => {
  it.each(SCENE_ROOMS.map((r) => r.scene!).filter((n) => n < 8))(
    'scene %i: a pose, one line, a fart, and everybody leaves through a door',
    (scene) => {
      const w = enter(scene, [0, 1, 2, 3]);
      hold(w, 0, 5);
      const d = doorOf(w);
      // the way is free by the time a scene ends
      w.zones = w.zones.filter((z) => z.kind !== ZONE.solid);
      if (d) w.heroes.forEach((h, i) => Object.assign(h, { x: d.x - 40 - i * 22, y: d.y, act: ACT.free, grounded: 1 }));
      finish(w);
      const seen: string[] = [];
      let posed = 0;
      for (let n = 0; n < 400 && !outroOver(w); n++) {
        w.step([0, 0, 0, 0]);
        seen.push(...w.events.map((e) => e.type));
        posed = Math.max(posed, w.heroes.filter((h) => h.act === ACT.emote).length);
      }
      expect(posed).toBe(4);
      expect(seen.filter((e) => e === 'line')).toHaveLength(1);
      expect(seen.filter((e) => e === 'smell')).toHaveLength(1);
      expect(outroOver(w)).toBe(true);
      expect(w.run.t).toBeLessThan(leaveAt(w) + 180);
    },
  );

  it('after the last scene nobody says anything, and the pictures come at once', () => {
    const w = enter(8, [0, 1, 2, 3]);
    finish(w);
    const seen: string[] = [];
    for (let n = 0; n < 60 && !outroOver(w); n++) {
      w.step([0, 0, 0, 0]);
      seen.push(...w.events.map((e) => e.type));
    }
    expect(outroOver(w)).toBe(true);
    expect(seen).not.toContain('line');
    expect(seen).not.toContain('smell');
  });

  it('game over knows how far it went, also with everybody on the ground', () => {
    const w = enter(2, [0, 1]);
    w.heroes.forEach((h) => h.on && Object.assign(h, { x: 850, act: ACT.down }));
    expect(farOf(w)).toBeGreaterThan(0.35);
    expect(w.heroes[0]!.act).toBe(ACT.down);
  });

  it('three chapters hold all eight scenes, each once', () => {
    expect(CHAPTERS.flatMap((c) => Array.from({ length: c.to - c.from + 1 }, (_, i) => c.from + i))).toEqual(
      SCENE_ROOMS.map((r) => r.scene),
    );
  });
});

describe('the results', () => {
  it('match what really happened, counted a second way, while four robots play a scene', () => {
    // no bean cans in the booth, because what a can does to its friends is nobody's work
    const w = enter(1, [0, 1, 2, 3]);
    const bots = [0, 1, 2, 3].map((i) => new Bot(i, 7 + i));
    const tally = new Tally();
    let lost = 0;
    let nobody = 0;
    const farts = [0, 0, 0, 0];
    for (let n = 0; n < 60 * 150 && w.run.phase !== PHASE.done; n++) {
      const before = new Map(w.foes.map((f) => [f, f.hp]));
      w.step(bots.map((b) => b.think(w)) as unknown as Inputs);
      tally.step(w);
      // health that is really gone, whoever took it.
      for (const [f, hp] of before) if (f.kind < FOE.lever) lost += Math.max(0, hp - Math.max(0, f.hp));
      for (const e of w.events) if (e.type === 'boost' || e.type === 'toot') farts[e.who]!++;
      // a falling lantern belongs to nobody
      for (const e of w.events) if (e.type === 'dealt' && e.who < 0) nobody += e.n;
    }
    expect(w.run.phase).toBe(PHASE.done);
    const damage = tally.lines.reduce((n, l) => n + l.damage, 0);
    expect(damage).toBeGreaterThan(300);
    expect(Math.abs(damage + nobody - lost) / lost).toBeLessThan(0.01);
    expect(tally.lines.map((l) => l.farts)).toEqual(farts);
    expect(tally.lines.reduce((n, l) => n + l.beaten, 0)).toBeGreaterThan(10);
  });

  it('count a hit for no more than what was left of him', () => {
    const w = enter(1, [0]);
    const f = Object.assign(spawnFoe(w, FOE.sock, 300, 234), { hp: 10, max: 10 });
    const tally = new Tally();
    hitFoe(w, f, { damage: 50, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    tally.step(w);
    expect(tally.lines[0]).toMatchObject({ damage: 10, beaten: 1, combo: 1 });
  });

  it('a combo ends when he is hit, or when he takes too long', () => {
    const w = enter(1, [0]);
    const tally = new Tally();
    const send = (type: 'hit' | 'hurt' | null) => {
      w.events = [];
      if (type) w.emit(type, 0, 0, 0, 5);
      tally.step(w);
    };
    for (const e of ['hit', 'hit', 'hit', 'hurt', 'hit'] as const) send(e);
    expect(tally.lines[0]!.combo).toBe(3);
    for (let n = 0; n <= COMBO_GAP; n++) send(null);
    for (const e of ['hit', 'hit', 'hit'] as const) send(e);
    expect(tally.lines[0]!.combo).toBe(3);
  });

  it('everybody gets a prize, and no two the same', () => {
    const lines = [{ ...NOTHING, damage: 900, beaten: 9 }, { ...NOTHING, farts: 30 }, { ...NOTHING, helped: 4, lives: 1 }, NOTHING];
    const names = awards(lines).map((a) => a.name);
    expect(new Set(names).size).toBe(4);
    expect(names.slice(0, 3)).toEqual(['Heavy Hands', 'Wind Section', 'Good Friend']);
    expect(awards([NOTHING, NOTHING, NOTHING, NOTHING]).every(Boolean)).toBe(true);
    expect(PRIZES.length).toBeGreaterThanOrEqual(4);
  });

  it('alone, the prize still depends on how it was played', () => {
    // what the real key press runs of JARL and INK ended with
    const jarl = { damage: 2148, beaten: 51, combo: 24, lives: 6, helped: 0, farts: 22 };
    const ink = { damage: 2124, beaten: 47, combo: 40, lives: 7, helped: 0, farts: 27 };
    expect(awards([jarl])[0]!.name).toBe('Laundry Day');
    expect(awards([ink])[0]!.name).toBe('Wind Section');
  });

  it('somebody who is still smashing does not lose them', () => {
    // ten presses a second from the first moment on
    let last = 0;
    for (let t = 6; t < 900; t += 6) {
      expect(pressed(t, last)).toBe('wait');
      last = t;
    }
    expect(pressed(ROLLED - 20, 0)).toBe('land');
    expect(pressed(ROLLED + 10, 0)).toBe('wait');
    expect(pressed(ROLLED + REST.stay, 0)).toBe('on');
  });

  it('the numbers start at nothing and end on the truth', () => {
    expect(rolled(1234.4, 0, 0)).toBe(0);
    for (let row = 0; row < 6; row++) expect(rolled(1234.4, row, ROLLED)).toBe(1234);
  });
});

describe('a Sock Storm', () => {
  it('lasts 45 seconds, pays for every hit, hurts nobody, and ends in one explosion', () => {
    const w = world(
      ROOMS.findIndex((r) => r.scene === STORM),
      [0, 3],
    );
    const bots = [0, 1].map((i) => new Bot(i, 3 + i));
    const full = w.heroes.map((h) => h.hp);
    const had = w.run.bowls;
    let hits = 0;
    let bang = 0;
    let most = 0;
    while (w.run.phase !== PHASE.done && w.run.tick < STORM_TIME + 400) {
      // a hit in the very last step still pays
      const storms = !w.run.part;
      w.step([bots[0]!.think(w), bots[1]!.think(w), 0, 0]);
      if (storms) hits += w.events.filter((e) => e.type === 'hit' && e.who >= 0).length;
      if (w.events.some((e) => e.type === 'laundry')) bang = w.run.tick;
      expect(w.heroes.map((h) => h.hp)).toEqual(full);
      most = Math.max(most, w.foes.length);
    }
    expect(Math.abs(bang - STORM_TIME)).toBeLessThan(5);
    expect(hits).toBeGreaterThan(60);
    expect(w.run.d).toBe(hits);
    // forty slices are a life, up to nine lives
    expect(Math.min(9, had + Math.floor(hits / 40))).toBe(w.run.bowls);
    expect(w.run.c).toBeGreaterThan(9);
    expect(most).toBeLessThan(40);
  });
});

describe('best waves', () => {
  it('keeps an old best wave from before there was a list', () => {
    expect(readWaves(undefined, 7)).toEqual({ all: 7, hero: [0, 0, 0, 0], crew: [0, 0, 0, 0] });
    expect(readWaves({ all: 3, hero: [1, 'x'], crew: null }, 7)).toEqual({ all: 7, hero: [1, 0, 0, 0], crew: [0, 0, 0, 0] });
  });
  it('has one for everybody alone and one for every size of crew', () => {
    let now = readWaves({}, 5);
    const play = (wave: number, heroes: number[]) => {
      const r = record(now, wave, heroes);
      now = r.waves;
      return r.broke;
    };
    expect(play(4, [2])).toBe('hero');
    expect(play(4, [2])).toBeNull();
    expect(play(3, [0, 1])).toBe('crew');
    expect(play(6, [3, 2, 1])).toBe('all');
    expect(play(5, [0, 1, 2, 3])).toBe('crew');
    expect(now).toEqual({ all: 6, hero: [0, 0, 4, 0], crew: [0, 3, 6, 5] });
    expect([bestFor(now, [2]), bestFor(now, [1, 1]), bestFor(now, [0])]).toEqual([4, 3, 0]);
  });
});
