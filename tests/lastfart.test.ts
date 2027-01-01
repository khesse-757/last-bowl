import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { arrange } from '../src/input/touch';
import { TouchReader } from '../src/input/touchReader';
import { DEFAULTS } from '../src/game/settings';
import { APART, tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { FRIENDS, lastCall, PLACES } from '../src/sim/scenes/blue/last';
import { BOWL } from '../src/sim/scenes/blue/plan';
import { STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, PHASE, type EventType } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { lastKeys } from '../src/ui/lastLine';
import { LEVELS } from '../src/ui/sceneSelect';
import { BTN, world } from './helpers';

const at = (part: number, crew = [0], robots = 0): World => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  w.run.robots = robots;
  startScene(w, part);
  return w;
};
const seen: EventType[] = [];
const run = (w: World, steps: number, bits: number[] = []) => {
  seen.length = 0;
  for (let n = 0; n < steps; n++) {
    w.step([bits[0] ?? 0, bits[1] ?? 0, bits[2] ?? 0, bits[3] ?? 0]);
    seen.push(...w.events.map((e) => e.type));
  }
};
const toCall = (w: World, bits: number[] = []) => {
  for (let n = 0; n < 400 && !lastCall(w); n++) run(w, 1, bits);
  expect(lastCall(w)).toBe(true);
};

describe('the last fart', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])('crew %j: every empty bar fills in one gulp, with one sound', (crew) => {
    const w = at(STEP.last, crew);
    for (const h of w.heroes) h.special = 0;
    run(w, 10);
    expect(w.heroes[0]!.special).toBeLessThan(100);
    expect(seen.filter((e) => e === 'gulp')).toHaveLength(1);
    run(w, 30);
    for (const h of w.heroes) if (h.on) expect(h.special).toBe(100);
    expect(seen).not.toContain('gulp');
  });

  it('nothing but Special does it', () => {
    const w = at(STEP.last);
    toCall(w);
    const { x } = w.heroes[0]!;
    for (const b of Object.values(BTN).filter((bit) => bit !== BTN.special)) {
      run(w, 5, [b]);
      run(w, 5);
    }
    expect(w.run.a).toBe(0);
    expect(w.heroes[0]!.act).toBe(ACT.free);
    expect(w.heroes[0]!.x).toBe(x);
    run(w, 1, [BTN.special]);
    expect(w.run.a).toBe(1);
  });

  it('is his part of it, not his signature', () => {
    const w = at(STEP.last, [0, 1, 2, 3]);
    toCall(w);
    run(w, 60, [BTN.special, BTN.special]);
    expect(seen).not.toContain('sign');
    expect(seen).toContain('lastfart');
  });

  it('with friends on many devices it waits for everybody, and for the last one five seconds', () => {
    const w = at(STEP.last, [0, 1, 2, 3], 8);
    w.run.robots |= APART;
    toCall(w);
    run(w, 30, [BTN.special]);
    expect(w.run.a).toBe(0);
    run(w, 5, [0, BTN.special]);
    expect(w.run.a).toBe(0);
    // the fourth is a robot, and a robot does not count
    run(w, 1, [0, 0, BTN.special]);
    expect(w.run.a).toBe(1);

    const slow = at(STEP.last, [0, 1, 2, 3]);
    slow.run.robots = APART;
    toCall(slow);
    run(slow, 1, [BTN.special]);
    run(slow, FRIENDS - 2);
    expect(slow.run.a).toBe(0);
    run(slow, 6);
    expect(slow.run.a).toBeGreaterThan(0);
  });

  it('every device shows the button of its own people only', () => {
    const w = at(STEP.last, [0, 1, 2, 3], 8);
    const guide = { device: 'keys', layout: 'arrows' } as unknown as Parameters<typeof lastKeys>[1];
    w.mine = 0b0100;
    expect(lastKeys(w, guide).map((k) => [k.seat, k.touch])).toEqual([[2, false]]);
    expect(lastKeys(w, { ...guide, device: 'touch' }).map((k) => [k.seat, k.touch])).toEqual([[2, true]]);
    w.mine = 0b0011;
    expect(lastKeys(w, guide).map((k) => k.seat)).toEqual([0, 1]);
    w.mine = 0;
    expect(lastKeys(w, guide).map((k) => k.seat)).toEqual([0, 1, 2]);
  });

  it('a button held from the fight does not count, a new press does', () => {
    const w = at(STEP.stand);
    run(w, 1, [BTN.special]);
    startScene(w, STEP.last);
    run(w, 600, [BTN.special]);
    expect(w.run.a).toBe(0);
    run(w, 1);
    run(w, 1, [BTN.special]);
    expect(w.run.a).toBe(1);
  });

  it('a press on the way to the bowl is forgotten', () => {
    const w = at(STEP.last, [0, 1, 2, 3]);
    w.heroes[3]!.x = 700;
    while (!lastCall(w)) run(w, 1, [w.run.tick % 2 ? BTN.special : 0]);
    w.heroes.forEach((h, n) => expect(Math.abs(h.x - BOWL.x - PLACES[n]!)).toBeLessThan(2));
    run(w, 60);
    expect(w.run.a).toBe(0);
  });

  it('goes by itself after twenty seconds, and not before', () => {
    const w = at(STEP.last);
    run(w, 1199);
    expect(w.run.a).toBe(0);
    run(w, 5);
    expect(w.run.a).toBeGreaterThan(0);
  });

  it('robots wait for people, and a crew of robots does it alone', () => {
    const play = (robots: number, steps: number) => {
      const w = at(STEP.last, [0, 1, 2, 3], robots);
      const bots = [0, 1, 2, 3].map((i) => new Bot(i, i + 3));
      for (let n = 0; n < steps && !w.run.a; n++)
        run(
          w,
          1,
          bots.map((b, i) => ((robots >> i) & 1 ? b.think(w) : 0)),
        );
      return w;
    };
    expect(play(14, 1150).run.a).toBe(0);
    expect(play(15, 500).run.a).toBe(1);
    // even a robot that presses does not take it away
    const w = at(STEP.last, [0, 1], 2);
    toCall(w);
    run(w, 5, [0, BTN.special]);
    expect(w.run.a).toBe(0);
  });

  it('works the same after losing the last stand', () => {
    const w = at(STEP.stand);
    expect(w.run.mark).toBe(STEP.stand);
    w.run.phase = PHASE.over;
    tryAgain(w);
    expect(w.run.part).toBe(STEP.stand);
    startScene(w, STEP.last);
    w.heroes[0]!.special = 0;
    toCall(w);
    expect(w.heroes[0]!.special).toBe(100);
    run(w, 1, [BTN.special]);
    expect(w.run.a).toBe(1);
  });

  it('from Level Select, The last stand leads to it, with robots and a person who holds the button', { timeout: 60000 }, () => {
    const level = LEVELS.find((l) => l.title === 'The last stand')!;
    const w = at(level.part, [0, 1, 2, 3], 14);
    const bots = [0, 1, 2, 3].map((i) => new Bot(i, i + 11));
    let held = 0;
    for (let n = 0; n < 60 * 400 && w.run.part !== STEP.last; n++) {
      if (w.run.phase === PHASE.over) tryAgain(w);
      const bits = bots.map((b) => b.think(w));
      held = bits[0]!;
      run(w, 1, bits);
    }
    expect(w.run.part).toBe(STEP.last);
    toCall(w, [held | BTN.special]);
    run(w, 100, [held | BTN.special]);
    expect(w.run.a).toBe(0);
    run(w, 1);
    run(w, 1, [BTN.special]);
    expect(w.run.a).toBe(1);
  });
});

describe('what it tells you to press', () => {
  it('names the key of the layout, and gives everybody his own', () => {
    const w = at(STEP.last, [0, 1, 2]);
    w.run.robots = 4;
    expect(lastKeys(w, { device: 'keys', layout: 0 })).toEqual([
      { seat: 0, key: 'F', touch: false },
      { seat: 1, key: 'Right shoulder', touch: false },
    ]);
    expect(lastKeys(w, { device: 'keys', layout: 1 })[0]!.key).toBe(';');
    expect(lastKeys(w, { device: 'touch', layout: 0 }).map((k) => k.touch)).toEqual([true, false]);
  });

  it.each([[568, 320], [667, 375], [844, 390], [932, 430]])('at %i by %i Special grows on the glass and touches nothing', (width, height) => {
    for (const leftHanded of [false, true])
      for (const buttonSize of [0.8, 1, 1.25]) {
        const set = { ...DEFAULTS, leftHanded, buttonSize };
        const inset = { left: 0, right: 0, bottom: 0 };
        const small = arrange(width, height, inset, set).pads.at(-1)!;
        const { pads } = arrange(width, height, inset, set, true);
        const large = pads.at(-1)!;
        expect(large.r).toBeGreaterThan(small.r * 1.5);
        expect(large.y - large.r).toBeGreaterThan(0);
        for (const p of pads.slice(0, -1)) expect(Math.hypot(p.x - large.x, p.y - large.y)).toBeGreaterThan(p.r + large.r);
      }
  }); // prettier-ignore

  it('a thumb that rests on the glass while it grows has to press again', () => {
    const r = new TouchReader();
    r.layout = { stickFrom: 0, stickTo: 300, pads: [{ bit: BTN.special, x: 500, y: 200, r: 30 }] };
    const thumb = { id: 1, x: 500, y: 200 };
    expect(r.update([thumb])).toBe(BTN.special);
    r.rest();
    expect(r.update([thumb])).toBe(0);
    expect(r.update([])).toBe(0);
    expect(r.update([thumb])).toBe(BTN.special);
  });
});
