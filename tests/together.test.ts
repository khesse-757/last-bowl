import { describe, expect, it } from 'vitest';
import { shareOut, everyoneCanPlay } from '../src/input/seats';
import { spawnFoe } from '../src/sim/enemies';
import { BTN } from '../src/sim/input';
import { LEASH } from '../src/sim/leash';
import { FLOOR } from '../src/sim/rooms';
import { FOE, MODE, PHASE } from '../src/sim/state';
import { fitView } from '../src/render/view';
import { Camera } from '../src/render/camera';
import { STREET, world } from './helpers';

describe('two people at one screen', () => {
  it('keyboard and gamepad: the first keeps the keys, the second gets the gamepad', () => {
    expect(shareOut(2, 1)).toEqual([{ pad: -1, keys: true }, { pad: 0, keys: false }]); // prettier-ignore
    expect(everyoneCanPlay(2, 1)).toBe(true);
  });

  it('two gamepads: one each, and the keyboard still works for the first', () => {
    expect(shareOut(2, 2)).toEqual([{ pad: 0, keys: true }, { pad: 1, keys: false }]); // prettier-ignore
  });

  it('alone, a gamepad and the keyboard both work', () => {
    expect(shareOut(1, 1)).toEqual([{ pad: 0, keys: true }]);
  });

  it('says so when somebody has nothing to hold', () => {
    expect(everyoneCanPlay(2, 0)).toBe(false);
    expect(everyoneCanPlay(4, 2)).toBe(false);
    expect(everyoneCanPlay(4, 3)).toBe(true);
  });

  it('each moves their own hero, and nobody walks out of the shared picture', () => {
    const w = world(STREET, [0, 3]);
    w.run.people = 0b11;
    const [a, b] = w.heroes;
    a!.x = 480;
    b!.x = 470;
    const camera = new Camera();
    for (let i = 0; i < 400; i++) {
      w.foes = [];
      w.step([BTN.right, BTN.left, 0, 0]);
      camera.follow(w, 480, 0);
    }
    expect(a!.x).toBeGreaterThan(600);
    expect(b!.x).toBeLessThan(400);
    expect(a!.x - b!.x).toBeLessThanOrEqual(LEASH + 0.01);
    for (const h of [a!, b!]) {
      expect(h.x - camera.x).toBeGreaterThan(16);
      expect(h.x - camera.x).toBeLessThan(464);
    }
  });

  it('a robot friend is not on the leash', () => {
    const w = world(STREET, [0, 3]);
    const [a, b] = w.heroes;
    a!.x = 40;
    b!.x = 900;
    w.step([0, 0, 0, 0]);
    expect(b!.x - a!.x).toBeGreaterThan(800);
  });
});

describe('a full street', () => {
  const most = (players: number[]) => {
    const w = world(STREET, players);
    w.safeMode = true;
    Object.assign(w.run, { phase: PHASE.fight, spawned: 99, t: 0 });
    for (let i = 0; i < 12; i++) spawnFoe(w, FOE.sock, 400 + i * 14, FLOOR);
    let top = 0;
    for (let i = 0; i < 900; i++) {
      w.step([0, 0, 0, 0]);
      const busy = w.foes.filter((f) => f.mode === MODE.warn || f.mode === MODE.act || f.mode === MODE.cling).length;
      top = Math.max(top, busy);
    }
    return top;
  };

  it('never has more than a few enemies attacking at once: three, and one more per friend', () => {
    expect(most([0])).toBe(3);
    expect(most([0, 1, 2, 3])).toBeLessThanOrEqual(6);
    expect(most([0, 1, 2, 3])).toBeGreaterThan(3);
  });

  it('sends them from both sides', () => {
    const w = world(STREET, [0]);
    const sides = new Set<number>();
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) {
      w.step([0, 0, 0, 0]);
      for (const f of w.foes.filter((o) => !seen.has(o.id))) {
        seen.add(f.id);
        sides.add(Math.sign(f.x - w.heroes[0]!.x));
      }
    }
    expect(sides.size).toBe(2);
  });

  it('the wide view is exactly one whole step smaller and shows more street', () => {
    const [near, wide] = [fitView(844, 390, 3), fitView(844, 390, 3, true)];
    expect(wide.scale).toBe(near.scale - 1);
    expect(wide.width).toBeGreaterThan(near.width);
  });
});
