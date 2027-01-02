import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { courseTask, drillPart, heroPart, HEROES } from '../src/sim/scenes/courses';
import { FIRST_SCENE, SCHOOL } from '../src/sim/scenes/rooms';
import { cheers, schoolOut, taskOf } from '../src/sim/scenes/school';
import { ACT, FOE } from '../src/sim/state';
import { PARTNERS } from '../src/sim/training';
import { DRILL_SAYS, SAYS } from '../src/ui/lessonBoard';
import type { World } from '../src/sim/world';
import { PAGES } from '../src/ui/roster';
import { defaultTuning } from '../src/sim/tuning';
import { world } from './helpers';

/** What everybody can do in his own colors, what needs no button, and what is a part of another lesson. */
const COMMON = ['Jump', 'Gas Boost', 'Ledge Grab', 'Crouch', 'Link', 'The Big One', 'Ramen for Everyone'];
const BY_ITSELF = ['Unstoppable', 'Chai Thermos', 'Rush', 'Bright Card', 'Natural 20', 'Whistle'];
const EMOTES = ['Tiny Viking', 'Keepy Uppies', 'Two Step', 'Tea Time'];
const OTHER_WAYS = ['Low Sweep', 'Toe Poke', 'Leg Sweep', 'Ankle Zap', 'High Blast', 'Low Blast', 'High Cross', 'Daisy Cutter', 'Sky Blast', 'Ground Blast', 'High Throw', 'Low Throw', 'Heel Drop', 'Falling Spin']; // prettier-ignore
const INSIDE: Readonly<Record<string, string>> = { 'Thunder God': 'Thunderclap', 'Brick Blaster': 'Quick Reload', 'His Ball': 'Keep It Up', 'Violet Blast': 'Full Charge', 'Card Throw': 'Card Rain' }; // prettier-ignore

const open = (hero: number, part: number) => {
  const w = world(FIRST_SCENE + SCHOOL - 1, [hero], 4);
  startScene(w, part);
  return w;
};

/** What the picture says, in buttons. */
const again = (bit: number) => (t: number) => (t % 110 < 5 || (t % 110 > 18 && t % 110 < 24) ? bit : 0);
const DOES: Readonly<Record<string, (t: number, w: World) => number>> = {
  three: (t) => (t % 24 < 5 ? BTN.smash : 0),
  beat: (t) => (t % 20 < 5 ? BTN.smash : 0),
  big: (t) => (t % 40 < 5 ? BTN.special : 0),
  bricks: (t, w) => (w.run.a < 2 ? (t % 40 < 5 ? BTN.shoot : 0) : t % 30 < 5 ? BTN.smash : 0),
  vault: again(BTN.jump),
  flick: again(BTN.jump),
  dash: again(BTN.jump),
  hop: again(BTN.jump),
  kick: (t, w) => {
    const way = w.heroes[0]!.x < w.room.width / 2 ? BTN.left : BTN.right;
    const near = Math.min(w.heroes[0]!.x, w.room.width - w.heroes[0]!.x) < 30;
    return way | (near ? again(BTN.jump)(t) : 0);
  },
  fly: (t) => (t % 110 < 60 ? BTN.jump : 0),
  dive: (t) => (t % 90 < 14 ? BTN.jump : t % 90 > 20 && t % 90 < 26 ? BTN.smash : 0),
  meteor: (t) => (t % 300 < 80 ? BTN.shoot | BTN.up : t % 300 < 84 ? BTN.up : 0),
  sky: (t) => (t % 70 < 10 ? BTN.jump : t % 70 > 20 && t % 70 < 26 ? BTN.smash : 0),
  wall: () => BTN.down,
  laugh: (t) => (t % 40 < 5 ? BTN.support : 0),
  punt: (t) => (t % 110 < 80 ? BTN.shoot : 0),
  again: (t) => (t % 10 < 5 ? BTN.shoot : 0),
  car: (t) => (t % 40 < 5 ? BTN.support : 0),
  charge: (t) => (t % 150 < 125 ? BTN.shoot : 0),
  ink: (t) => (t % 40 < 5 ? BTN.support : 0),
  road: (t) => (t % 70 < 10 ? BTN.jump : t % 70 > 18 && t % 70 < 24 ? BTN.special : 0),
  cards: (t) => (t % 90 < 50 ? BTN.jump : 0) | (t % 90 > 16 && t % 20 < 6 ? BTN.shoot : 0),
  camp: (t) => (t < 5 ? BTN.support : 0),
};

describe.each([0, 1, 2, 3])('what only hero %i can do', (hero) => {
  it('is every move that is his alone in Meet the Crew', () => {
    const taught = HEROES[hero]!.map((t) => t.name);
    const own = PAGES[hero]!.moves(defaultTuning()).map((m) => m.name).filter((n) => ![...COMMON, ...BY_ITSELF, ...EMOTES, ...OTHER_WAYS].includes(n)); // prettier-ignore
    for (const name of own) expect(taught, name).toContain(INSIDE[name] ?? name);
    for (const name of taught) expect(own).toContain(name);
  });
  it('can be done one after the other in a minute and a half', () => {
    const w = open(hero, heroPart(hero));
    const seen: string[] = [];
    for (let n = 0; n < 5400 && !schoolOut(w); n++) {
      const { id } = taskOf(w)!;
      if (seen.at(-1) !== id) seen.push(id);
      w.step([cheers(w) ? 0 : DOES[id]!(w.run.partT, w), 0, 0, 0] as Inputs);
    }
    expect(schoolOut(w), seen.join()).toBe(true);
    expect(seen).toEqual(HEROES[hero]!.map((t) => t.id));
    if (process.env.SHOW) console.warn(hero, w.run.tick / 60, seen.join(' '));
  });
  it('waits for as long as it takes', () => {
    HEROES[hero]!.forEach((t, n) => {
      const w = open(hero, heroPart(hero) + n);
      for (let k = 0; k < 900; k++) w.step([0, 0, 0, 0]);
      expect(taskOf(w)?.id).toBe(t.id);
      expect(w.heroes[0]!.act).not.toBe(ACT.down);
    });
  });
});

describe('the drills', () => {
  it.each(PARTNERS.filter((k) => k !== FOE.dog).map((k) => [k]))(
    'enemy %i can be beaten by every hero, one round, and nobody goes down',
    (kind) => {
      const took = [0, 1, 2, 3].map((hero) => {
        const w = open(hero, drillPart(kind));
        const bot = new Bot(0, 9 + hero);
        for (let n = 0; n < 60 * 150 && !schoolOut(w); n++) {
          w.step([bot.think(w), 0, 0, 0]);
          expect(w.heroes[0]!.act).not.toBe(ACT.down);
        }
        expect(schoolOut(w), `hero ${hero}`).toBe(true);
        return Math.round(w.run.c / 6) / 10;
      });
      if (process.env.SHOW) console.warn('kind', kind, took.join(' '));
    },
  );
  it('the dog wants company and nothing else', () => {
    const w = open(0, drillPart(FOE.dog));
    for (let n = 0; n < 2400 && !schoolOut(w); n++) {
      const dog = w.foes.find((f) => f.kind === FOE.dog);
      const gap = dog ? dog.x - w.heroes[0]!.x : 0;
      w.step([Math.abs(gap) > 20 ? (gap > 0 ? BTN.right : BTN.left) : BTN.down, 0, 0, 0] as Inputs);
    }
    expect(schoolOut(w)).toBe(true);
  });
});

it('everything has a line of five words at most', () => {
  for (const t of HEROES.flat()) expect(SAYS[t.id]?.words.split(' ').length, t.id).toBeLessThanOrEqual(5);
  for (const k of PARTNERS) {
    expect(DRILL_SAYS[k]?.words.split(' ').length, String(k)).toBeLessThanOrEqual(5);
    expect(courseTask(drillPart(k))?.kind).toBe(k);
  }
});
