// Finds a way through Rooftop Rush that gets all of them, for one hero: `npx tsx tools/rushway.ts <hero> [beam]`.
// It tries many ways at once, a few steps at a time, and keeps the best. The presses go to tests/ways/rush-<hero>.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { HERO_SIZE } from '../src/sim/body';
import { BTN, type Inputs } from '../src/sim/input';
import { got, MINUTE } from '../src/sim/scenes/minute';
import { FIRST_SCENE, RUSH } from '../src/sim/scenes/rooms';
import { GOLD, SPOTS } from '../src/sim/scenes/rushCourse';
import { scoreOf } from '../src/sim/scenes/rush';
import { pack, unpack } from '../src/sim/snapshot';
import { ACT } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const kind = Number(process.argv[2] ?? 0);
const BEAM = Number(process.argv[3] ?? 60);
const HOLD = 5;
const tune = defaultTuning();
const fresh = (): World => new World(3, FIRST_SCENE + RUSH - 1, [kind, -1, -1, -1], tune);
const world = fresh();

/** What a few steps can be: a direction, and Jump let go, held, or pressed again. */
const ACTS: (readonly [number, number])[] = [];
for (const dir of [BTN.right, 0, BTN.left]) for (const jump of [0, 1, 2]) ACTS.push([dir, jump]);
ACTS.push([BTN.right | BTN.smash, 0]);
const bitsOf = ([dir, jump]: readonly [number, number], n: number): number =>
  (dir & BTN.smash ? (n ? dir : dir & ~BTN.smash) : dir) | (jump === 1 || (jump === 2 && n) ? BTN.jump : 0);

interface Way {
  state: Uint8Array;
  act: number;
  from: Way | null;
  worth: number;
  n: number;
}
function worth(w: World): number {
  const h = w.heroes[0]!;
  let v = scoreOf(w) * 100 - w.run.mark * 400 - (h.act === ACT.down ? 3000 : 0) - (w.run.d - w.run.a) * 60;
  SPOTS.forEach((s, k) => {
    if (k >= w.run.wave && s.x < h.x - 26 && !got(w, k)) v -= 130 + (h.x - s.x) * 0.6;
  });
  if (!w.run.b && h.x > GOLD.x + 30) v -= 200;
  // ahead is better than behind, a little
  return v + Math.min(60, (h.x - w.run.partT * 1.8) * 0.05) + h.gas * 0.05 - ((h.airUsed & 1) + ((h.airUsed >> 1) & 1)) * 2;
}
let ways: Way[] = [{ state: pack(world, false).slice(), act: 0, from: null, worth: 0, n: 0 }];
const began = performance.now();
for (let t = 0; t < MINUTE; t += HOLD) {
  const next = new Map<string, Way>();
  for (const way of ways)
    ACTS.forEach((a, act) => {
      unpack(world, way.state);
      if (world.heroes[0]!.act === ACT.down && act) return;
      for (let n = 0; n < HOLD; n++) world.step([bitsOf(a, n), 0, 0, 0] as Inputs);
      const h = world.heroes[0]!;
      const v = worth(world);
      const key =
        [h.x / 7, h.y / 9, h.vx * 1.5, h.vy, h.act].map(Math.round).join() + `,${h.airUsed},${h.grounded},${world.run.d},${world.run.b}`;
      const old = next.get(key);
      if (!old || old.worth < v) next.set(key, { state: pack(world, false).slice(), act, from: way, worth: v, n: t });
    });
  ways = [...next.values()].sort((a, b) => b.worth - a.worth).slice(0, BEAM);
  if (process.env.LOOK && t % 300 === 0) {
    unpack(world, ways[0]!.state);
    console.log(t, Math.round(world.heroes[0]!.x), 'got', world.run.d, 'missed', world.run.mark, 'gas', Math.round(world.heroes[0]!.gas));
  }
}
const acts: number[] = [];
for (let way: Way | null = ways[0]!; way?.from; way = way.from) acts.unshift(way.act);
// once more from the start, with everything a real game has
const real = fresh();
const presses: [number, number][] = [];
for (const act of acts)
  for (let n = 0; n < HOLD; n++) {
    const bits = bitsOf(ACTS[act]!, n);
    if (presses.at(-1)?.[0] === bits) presses.at(-1)![1]++;
    else presses.push([bits, 1]);
    real.step([bits, 0, 0, 0] as Inputs);
  }
const missed = SPOTS.map((_, n) => n).filter((n) => !got(real, n));
console.log(
  ['JARL', 'SPIDER', 'INK', 'COACH'][kind],
  `half ${HERO_SIZE[kind]!.half}`,
  'score',
  scoreOf(real),
  'chain',
  real.run.c,
  'missed',
  missed.map((n) => `${n}@${Math.round(SPOTS[n]!.x)},${Math.round(SPOTS[n]!.y)}`).join(' ') || 'nothing',
  `${Math.round((performance.now() - began) / 1000)} s`,
);
mkdirSync('tests/ways', { recursive: true });
writeFileSync(`tests/ways/rush-${kind}.json`, JSON.stringify(presses));
