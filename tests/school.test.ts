import { describe, expect, it } from 'vitest';
import { BTN, type Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { FIRST_SCENE, SCHOOL } from '../src/sim/scenes/rooms';
import { cheers, learned, schoolOut, taskOf, TASKS } from '../src/sim/scenes/school';
import { ACT, FOE, type Hero } from '../src/sim/state';
import { keyFor, LAYOUTS } from '../src/input/layouts';
import { SAYS } from '../src/ui/lessonBoard';
import { textWidth } from '../src/ui/text';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const ROOM = FIRST_SCENE + SCHOOL - 1;
const HEROES = ['JARL', 'SPIDER', 'INK', 'COACH'];
const school = (kind: number): World => new World(5 + kind, ROOM, [kind, -1, -1, -1], defaultTuning());
const press = (w: World, bits: number): void => w.step([bits, 0, 0, 0] as Inputs);

/** Somebody who has never played: he does what the picture says, and nothing else. */
function pupil(w: World): number {
  const me = w.heroes[0] as Hero;
  const t = w.run.partT;
  const id = cheers(w) ? '' : taskOf(w)?.id;
  const go = (x: number, near = 8) => (Math.abs(x - me.x) <= near ? 0 : x > me.x ? BTN.right : BTN.left);
  const at = taskOf(w)?.at?.(w, me);
  const tap = (bit: number, every = 16) => (w.run.tick % every < 4 ? bit : 0);
  const foe = w.foes.find((f) => f.kind !== FOE.dummy && f.kind < FOE.lever);
  const jumps = t % 90 < 9 || (t % 90 > 16 && t % 90 < 50 && me.kind === 3) || (me.kind !== 3 && t % 90 > 16 && t % 90 < 25);
  const thrice = [0, 16, 32].some((n) => t % 100 >= n && t % 100 < n + 8) ? BTN.jump : 0;
  const face = (x: number) => (Math.sign(x - me.x) === me.face ? 0 : go(x));
  switch (id) {
    case 'walk': return go(at!.x);
    case 'shelf': return go(at!.x) | (Math.abs(at!.x - me.x) < 40 && t % 60 < 20 ? BTN.jump : 0);
    case 'air': return jumps ? BTN.jump : 0;
    case 'bag': case 'stars': return go(at!.x, 34) || face(at!.x) || tap(BTN.smash);
    case 'lantern': return go(at!.x, 120) || face(at!.x) || tap(BTN.shoot);
    case 'boost': return thrice;
    case 'cloud': return go(at!.x, 30) || thrice;
    case 'red': return w.run.b && Math.abs(me.x - w.run.c) < 60 ? (w.run.c > 280 ? BTN.left : BTN.right) : 0;
    case 'duck': return w.missiles.some((m) => Math.abs(m.x - me.x) < 80) ? BTN.down : 0;
    case 'sock': case 'bug':
      if (!foe) return 0;
      if (w.missiles.some((m) => Math.abs(m.x - me.x) < 80)) return BTN.down;
      return go(foe.x, 34) || face(foe.x) || tap(BTN.smash);
    case 'special': return tap(BTN.special);
    case 'help': return go(at!.x, 14);
    case 'eat': return me.act === ACT.feast || me.act === ACT.emote ? 0 : tap(BTN.emote, 30);
  }
  return 0;
} // prettier-ignore

describe.each([0, 1, 2, 3])('the noodle school', (kind) => {
  it(`takes ${HEROES[kind]} through all six lessons in under two minutes, and nobody goes down`, async () => {
    const w = school(kind);
    const took: Record<string, number> = {};
    let low = Infinity;
    for (let n = 0; n < 2 * 3600 && !schoolOut(w); n++) {
      const id = taskOf(w)!.id;
      press(w, pupil(w));
      took[id] = (took[id] ?? 0) + 1;
      low = Math.min(low, w.heroes[0]!.hp);
      expect(w.heroes[0]!.act).not.toBe(ACT.down);
    }
    if (process.env.SHOW)
      (await import('node:fs')).appendFileSync(
        process.env.SHOW,
        `${HEROES[kind]} ${w.run.tick} ${JSON.stringify(took)} ${Math.round(low)}\n`,
      );
    expect(taskOf(w)?.id).toBeUndefined();
    expect(Object.keys(took)).toEqual(TASKS.map((t) => t.id));
  });

  it(`waits for ${HEROES[kind]} as long as he wants, and nobody can lose`, () => {
    for (let part = 0; part < TASKS.length; part++) {
      const w = school(kind);
      startScene(w, part);
      if (TASKS[part]!.id === 'eat') Object.assign(w.heroes[1]!, { on: 1, kind: 1, x: 200, y: 234, hp: 80 });
      expect(w.run.part).toBe(part);
      const { id } = TASKS[part]!;
      const alone = id === 'fills' || id === 'bar' || id === 'walk';
      for (let n = 0; n < 1500; n++) press(w, 0);
      expect(w.heroes[0]!.act).not.toBe(ACT.down);
      expect(w.run.bowls).toBeGreaterThan(0);
      if (!alone && id !== 'shelf') expect(taskOf(w)?.id, id).toBe(id);
    }
  });
});

it('only what was taught does anything', () => {
  const w = school(0);
  const all = Object.values(BTN).reduce((a, b) => a | b, 0);
  expect(learned(w, [all, all, 0, 0])).toEqual([BTN.left | BTN.right, 0, 0, 0]);
  w.run.part = TASKS.findIndex((t) => t.id === 'bag');
  expect(learned(w, [all, 0, 0, 0])[0] & BTN.shoot).toBe(0);
  expect(learned(w, [all, 0, 0, 0])[0] & BTN.smash).toBeTruthy();
});

it('says at most five words, and the real button fits for keys, touch and a gamepad', () => {
  for (const t of TASKS) expect(SAYS[t.id], t.id).toBeTruthy();
  for (const says of Object.values(SAYS)) {
    expect(says.words.split(' ').length).toBeLessThanOrEqual(5);
    for (const device of ['touch', 'keys', 'pad'] as const)
      for (const layout of LAYOUTS) {
        const caps = says.keys.map((k) => textWidth(keyFor({ device, layout } as never, k), 2) + 18);
        expect(
          caps.reduce((a, b) => a + b, 0),
          `${device} ${says.words}`,
        ).toBeLessThan(236);
        for (const k of says.keys) expect(keyFor({ device, layout } as never, k)).toBeTruthy();
      }
  }
});

it.each([0, 1, 2, 3])('hero %i may hit the bug instead of ducking, and the lesson still goes on once he ducks', (kind) => {
  for (const bit of [BTN.smash, BTN.shoot, BTN.shoot | BTN.special]) {
    const w = school(kind);
    startScene(
      w,
      TASKS.findIndex((t) => t.id === 'duck'),
    );
    const me = w.heroes[0] as Hero;
    // long presses as well, so the strong hits are in it
    for (let n = 0; n < 1500; n++) {
      const foe = w.foes.find((f) => f.kind === FOE.bug);
      const go = foe && Math.abs(foe.x - me.x) > 34 ? (foe.x > me.x ? BTN.right : BTN.left) : 0;
      press(w, go || (n % 70 < 50 ? bit : 0));
    }
    for (let n = 0; n < 3600 && !schoolOut(w) && taskOf(w)?.id !== 'bar'; n++) press(w, pupil(w));
    expect(taskOf(w)?.id, `button ${bit}`).toBe('bar');
  }
});
