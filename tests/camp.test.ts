import { expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { FOE, HERO, PHASE } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { BTN, hold, STREET, world } from './helpers';

const t = defaultTuning();
const pair = () => {
  const w = world(STREET, [HERO.coach, HERO.jarl]);
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99 });
  w.heroes.forEach((h, i) => Object.assign(h, { x: 300 + i * 30, hp: 40, gas: 100, special: 0 }));
  return w;
};

it('Cozy Camp heals 15 at once, then more, and healing a friend fills Special', () => {
  const w = pair();
  const seen = hold(w, BTN.support, 1);
  for (let n = 0; n < 12 && !seen.includes('heal'); n++) seen.push(...hold(w, 0, 1));
  expect(w.heroes[1]!.hp).toBeGreaterThanOrEqual(40 + t.camp.healNow);
  expect(w.heroes[0]!.special).toBeGreaterThanOrEqual(t.camp.healNow * t.special.perHeal);
  const hp = w.heroes[1]!.hp;
  hold(w, 0, 120);
  expect(w.heroes[1]!.hp - hp).toBeGreaterThan(t.camp.healPerSecond * 1.6);
});

it('whoever stands inside hits a little harder', () => {
  const w = pair();
  w.tune.whistle.times = 1;
  const f = Object.assign(spawnFoe(w, FOE.cologne, 365, FLOOR), { rest: 9999, hp: 900, max: 900 });
  hold(w, BTN.support, 1);
  hold(w, 0, 20);
  f.x = w.heroes[1]!.x + 35;
  const hits: { n: number; who: number; type: string }[] = [];
  for (let n = 0; n < 14; n++) {
    w.step([0, BTN.smash, 0, 0]);
    hits.push(...w.events.map((e) => ({ n: +e.n.toFixed(2), who: e.who, type: e.type })));
  }
  expect(hits.filter((e) => e.type === 'hit' || e.type === 'gasbite')).toEqual([
    { n: t.hammer1.damage * t.camp.harder, who: 1, type: 'hit' },
  ]);
});
