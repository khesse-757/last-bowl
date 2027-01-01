// How long a robot alone needs for Big Coo, and how many lives it costs: `node tools/coo.mjs [seeds] [spice]`
import { createServer } from 'vite';

const [seeds = '30', spice = '1'] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { World } = await load('/src/sim/world.ts');
const { startScene } = await load('/src/sim/scenes/index.ts');
const { Bot } = await load('/src/bot/bot.ts');
const { defaultTuning } = await load('/src/sim/tuning.ts');
const { tryAgain } = await load('/src/sim/bowls.ts');
const { ROOFS_PART } = await load('/src/sim/scenes/rooftops.ts');
const { FOE, PHASE } = await load('/src/sim/state.ts');
const { FIRST_SCENE } = await load('/src/sim/scenes/rooms.ts');
for (const kind of [0, 1, 2, 3]) {
  const took = [];
  const sum = { lives: 0, rung: 0, punts: 0 };
  for (let seed = 1; seed <= Number(seeds); seed++) {
    const w = new World(seed, FIRST_SCENE + 3, [kind], defaultTuning());
    w.run.spice = Number(spice);
    startScene(w, ROOFS_PART.fight);
    const bot = new Bot(0, seed + 101);
    let n = 0;
    for (; n < 60 * 400 && w.run.part === ROOFS_PART.fight; n++) {
      w.step([n < seed * 7 ? 0 : bot.think(w), 0, 0, 0]);
      for (const e of w.events) {
        if (e.type === 'bowl' && e.n < 0) sum.lives++;
        if (e.type === 'kill' && e.n === FOE.lever) sum.rung++;
        if (e.type === 'punt') sum.punts++;
      }
      if (w.run.phase === PHASE.over) tryAgain(w);
    }
    took.push(n / 60);
  }
  took.sort((a, b) => a - b);
  const per = (v) => (v / took.length).toFixed(1);
  console.log(
    `${['JARL', 'SPIDER', 'INK', 'COACH'][kind].padEnd(6)} mean ${(took.reduce((a, b) => a + b, 0) / took.length).toFixed(0)} s, middle ${took[took.length >> 1].toFixed(0)}, worst ${took.at(-1).toFixed(0)}, lives ${per(sum.lives)}, bell ${per(sum.rung)}, punts ${per(sum.punts)}`,
  );
}
await server.close();
