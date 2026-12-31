import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { act, piecesOf, sceneLength, type Scene } from '../src/ui/scenes';
import { defaultTuning } from '../src/sim/tuning';
import { PAGES } from '../src/ui/roster';
import { ablaze, ballOn } from '../src/render/ball';
import type { SheetInfo } from '../src/render/clips';
import { spawnFoe } from '../src/sim/enemies';
import { ACT, FOE, HERO, SHOT, type Hero } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { hurtHero } from '../src/sim/combat';
import { BTN, hold, knockDown, mash, ROOFTOP, STREET, world } from './helpers';

const book = JSON.parse(readFileSync('src/assets/heroes/book.json', 'utf8')) as Record<string, SheetInfo>;
const sheet = (h: Hero) => book[h.act === ACT.signature ? 'spidersign' : 'spider'] as SheetInfo;

/** Every ball of his there is to see: on him, on its trip, or on fire. */
const count = (w: World, i = 0): number => {
  const h = w.heroes[i]!;
  return (ballOn(w, h, sheet(h)) ? 1 : 0) + w.shots.filter((s) => s.kind === SHOT.ball && s.owner === i).length + (ablaze(w, h) ? 1 : 0);
};
const spider = (room = STREET) => {
  const w = world(room, [HERO.spider]);
  w.heroes[0]!.gas = 100;
  return w;
};
/** Presses, then checks every single step after it. */
const watch = (w: World, bits: number, steps: number) => {
  for (let n = 0; n < steps; n++) {
    w.step([bits, 0, 0, 0]);
    expect(count(w), `act ${w.heroes[0]!.act}, step ${n}`).toBe(1);
  }
};

describe('exactly one ball, at every moment', () => {
  it.each([
    ['standing', 0, 90],
    ['running', BTN.right, 90],
    ['crouching', BTN.down, 60],
    ['the whole kick combo', BTN.smash, 150],
    ['a low kick', BTN.down | BTN.smash, 60],
    ['juggling it for a long time', BTN.shoot, 400],
    ['juggling it on the run', BTN.right | BTN.shoot, 300],
    ['whistling for the car', BTN.support, 200],
    ['the emote', BTN.emote, 260],
  ])('%s', (_, bits, steps) => {
    const w = spider();
    watch(w, bits, steps);
    watch(w, 0, 200);
  });

  it('jumping, the flick jump, the boost, and the heel in the air', () => {
    const w = spider();
    for (const bits of [BTN.jump, 0, BTN.jump, 0, BTN.jump, 0, BTN.smash, 0]) watch(w, bits, 7);
    watch(w, 0, 90);
  });

  it.each([
    ['a tap', 0, 4],
    ['half a glow', 0, 30],
    ['the cannon', 0, 60],
    ['the cannon on the run', BTN.right, 60],
    ['the cannon from a crouch', BTN.down, 60],
    ['the meteor', BTN.up, 60],
  ])('%s, out there and all the way home', (_, more, held) => {
    const w = spider();
    for (let n = 0; n < 3; n++) {
      watch(w, more | BTN.shoot, held);
      watch(w, more, 260);
      expect(w.heroes[0]!.ammo).toBe(1);
    }
  });

  it('hurt, down, and up again', () => {
    const w = spider();
    hurtHero(w, 0, 20, 1);
    watch(w, 0, 60);
    w.heroes[0]!.safe = 0;
    knockDown(w, 0, 1);
    expect(w.heroes[0]!.act).toBe(ACT.down);
    watch(w, 0, 300);
  });

  it('knocked down while the ball is away', () => {
    const w = spider();
    hold(w, BTN.shoot, 6);
    hold(w, 0, 1);
    expect(w.heroes[0]!.ammo).toBe(0);
    w.heroes[0]!.safe = 0;
    knockDown(w, 0, 1);
    watch(w, 0, 400);
  });

  it('Kickstart, also when the ball was somewhere else', () => {
    for (const first of [0, BTN.shoot]) {
      const w = spider();
      hold(w, first, 6);
      hold(w, 0, 1);
      Object.assign(w.heroes[0]!, { special: 100, act: ACT.free });
      watch(w, BTN.special, 3);
      expect(w.heroes[0]!.act).toBe(ACT.signature);
      watch(w, 0, 260);
    }
  });

  it('mashing every button for a minute, with a crowd, in two rooms', () => {
    for (const [seed, room] of [
      [3, STREET],
      [8, ROOFTOP],
    ] as const) {
      const w = world(room, [HERO.spider, HERO.spider]);
      const press = mash(seed);
      for (let n = 0; n < 3600; n++) {
        if (n % 200 === 0) spawnFoe(w, FOE.sock, w.heroes[0]!.x + 80, 200);
        if (n % 700 === 0) Object.assign(w.heroes[0]!, { special: 100, gas: 100 });
        w.step(press());
        for (const i of [0, 1]) expect(count(w, i), `seed ${seed} step ${n} player ${i} act ${w.heroes[i]!.act}`).toBe(1);
      }
    }
  });

  it('every drawing says where the ball is, and none of them hides it in the ground', () => {
    for (const name of ['spider', 'spidersign']) {
      const info = book[name] as SheetInfo;
      const frames = new Set(Object.values(info.clips).flatMap((c) => c.frames));
      for (const f of frames) expect(info.balls?.[f], `${name} ${f}`).toHaveLength(3);
    }
  });
});

describe('in every menu too', () => {
  const things = JSON.parse(readFileSync('src/assets/things/book.json', 'utf8')) as Record<string, SheetInfo>;
  const sheets = Object.fromEntries(Object.entries({ ...book, ...things }).map(([name, info]) => [name, { info }]));
  const balls = new Set(things.fx!.clips.ball!.frames);
  const shows = (s: Scene, t: number) =>
    piecesOf(sheets, s, t).filter((p) => (p.sheet === 'fx' && balls.has(p.frame)) || p.sheet === 'fireball').length;

  it('standing in his seat, on the poster and on his page, at his feet', () => {
    const [him, ball] = piecesOf(sheets, act('spider', ['idle']), 0);
    expect(him!.sheet).toBe('spider');
    expect(ball).toMatchObject({ sheet: 'fx', x: 13, y: -4 });
  });

  it.each(PAGES[1]!.moves(defaultTuning()).map((m) => [m.name, m.scene] as const))(
    '%s: one ball, never none and never two',
    (name, scene) => {
      for (let t = 0; t < sceneLength(sheets, scene); t += 3) expect(shows(scene, t), `${name} at ${t}`).toBe(1);
    },
  );

  it('nobody else gets a ball', () => {
    for (const n of [0, 2, 3])
      for (const m of PAGES[n]!.moves(defaultTuning()))
        for (let t = 0; t < sceneLength(sheets, m.scene); t += 5) expect(shows(m.scene, t), m.name).toBe(0);
  });
});
