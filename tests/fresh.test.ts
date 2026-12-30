import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN } from '../src/sim/input';
import { boost } from '../src/sim/jump';
import { FLOOR, ROOMS } from '../src/sim/rooms';
import { FRESH_TIME, isTank, MEDALS, medalOf, SPOTS } from '../src/sim/scenes/fresh';
import { FRESH } from '../src/sim/scenes/rooms';
import { AIR, FOE, HERO, MODE, PHASE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const room = (crew: number[]) =>
  new World(
    3,
    ROOMS.findIndex((r) => r.scene === FRESH),
    crew,
    defaultTuning(),
  );
/** Right under crate number n, in the air, with the boost already used up. */
const under = (w: World, n: number) => {
  const f = w.foes.find((o) => o.tag === n && o.mode !== MODE.dying)!;
  Object.assign(w.heroes[0]!, { x: f.x, y: f.y, vy: 0, grounded: 0, airUsed: AIR.boost, gas: 30 });
  return f;
};

describe('Clear the Air', () => {
  it('has crates and tanks, and nobody who fights', () => {
    const w = room([HERO.jarl]);
    expect(w.foes.length).toBeGreaterThan(8);
    expect(w.foes.every((f) => f.kind === FOE.crate)).toBe(true);
    expect(w.foes.some(isTank)).toBe(true);
    expect(w.foes.some((f) => !isTank(f))).toBe(true);
  });

  it('knows no attacks: smash, shoot, support and special do nothing', () => {
    const w = room([HERO.jarl]);
    w.heroes[0]!.special = 100;
    const types = new Set<string>();
    for (let n = 0; n < 200; n++) {
      w.step([n % 4 < 2 ? BTN.smash | BTN.shoot | BTN.support | BTN.special : 0, 0, 0, 0]);
      for (const e of w.events) types.add(e.type);
    }
    expect(w.heroes[0]!.act).toBe(0);
    expect(w.run.d).toBe(0);
    for (const t of ['swing', 'shoot', 'hit', 'signature']) expect(types).not.toContain(t);
  });

  it('a fart opens a crate and gives the next fart back, and landing ends the chain', () => {
    const w = room([HERO.coach]);
    under(w, 0);
    boost(w, 0, 0);
    expect(w.run.a).toBeGreaterThan(0);
    expect(w.heroes[0]!.airUsed & AIR.boost).toBe(0);
    const best = w.run.c;
    Object.assign(w.heroes[0]!, { x: 25, y: FLOOR, vy: 0, grounded: 1 });
    w.gas.puffs.length = 0;
    for (let n = 0; n < 3; n++) w.step([0, 0, 0, 0]);
    expect(w.run.a).toBe(0);
    expect(w.run.c).toBe(best);
  });

  it('a tank fills all the gas and clears more air than a crate', () => {
    const cleared = (tank: boolean) => {
      const w = room([HERO.coach]);
      const f = w.foes.find((o) => isTank(o) === tank)!;
      w.foes = [f];
      w.fog.clear.fill(0);
      under(w, f.tag);
      boost(w, 0, 0);
      return { air: w.fog.clear.reduce((a, b) => a + b, 0), gas: w.heroes[0]!.gas };
    };
    const [crate, tank] = [cleared(false), cleared(true)];
    expect(tank.air).toBeGreaterThan(crate.air * 1.5);
    expect(tank.gas).toBe(100);
  });

  it('every hero lasts 45 seconds in there, gets hurt by nothing, and can earn a medal', () => {
    for (const crew of [[HERO.jarl], [HERO.spider], [HERO.ink], [HERO.coach], [0, 1, 2, 3]]) {
      const chains = [1, 2, 3].map((seed) => {
        const w = room(crew);
        const bots = crew.map((_, i) => new Bot(i, seed + i * 7));
        const full = w.heroes.map((h) => h.hp);
        let end = 0;
        while (w.run.phase !== PHASE.done && w.run.tick < FRESH_TIME + 400) {
          w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as never);
          if (w.run.part && !end) end = w.run.tick;
          expect(w.heroes.map((h) => h.hp)).toEqual(full);
          expect(w.foes.length).toBeLessThanOrEqual(SPOTS.length + 4);
        }
        expect(Math.abs(end - FRESH_TIME)).toBeLessThan(5);
        expect(w.run.phase).toBe(PHASE.done);
        return w.run.c;
      });
      expect(medalOf(Math.max(...chains))).toBeGreaterThan(0);
    }
  }, 60000);

  it('medals go up', () => {
    expect([MEDALS[0] - 1, ...MEDALS].map(medalOf)).toEqual([0, 1, 2, 3]);
  });
});
