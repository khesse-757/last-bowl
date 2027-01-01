// How long the second half inside the moon takes a robot alone: `node tools/deeper.mjs [seeds] [spice] [0-3, one hero]`. Runs over a minute say where it went. Mean and worst per hero, and how much of it was the third and the fourth string.
import { createServer } from 'vite';

const [seeds = '40', spice = '1', hero = ''] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { World } = await load('/src/sim/world.ts');
const { startScene } = await load('/src/sim/scenes/index.ts');
const { Bot } = await load('/src/bot/bot.ts');
const { defaultTuning } = await load('/src/sim/tuning.ts');
const { tryAgain } = await load('/src/sim/bowls.ts');
const { STEP } = await load('/src/sim/scenes/finale.ts');
const { ACT, FOE, PHASE, ZONE } = await load('/src/sim/state.ts');
const { FIRST_SCENE } = await load('/src/sim/scenes/rooms.ts');

for (const kind of hero ? [Number(hero)] : [0, 1, 2, 3]) {
  const took = [];
  const third = [];
  let lives = 0;
  for (let seed = 1; seed <= Number(seeds); seed++) {
    const w = new World(seed, FIRST_SCENE + 7, [kind], defaultTuning());
    w.run.spice = Number(spice);
    startScene(w, STEP.inside);
    const bot = new Bot(0, seed + 101);
    for (let n = 0; n < (seed * 23) % 500; n++) w.step([0, 0, 0, 0]);
    let all = 0;
    let first = 0;
    const why = { sky: 0, down: 0, mold: 0, champUp: 0, champDown: 0, fight: 0 };
    for (let n = 0; n < 60 * 300 && w.run.part < STEP.stand; n++) {
      w.step([bot.think(w), 0, 0, 0]);
      if (w.run.part !== STEP.deeper) continue;
      all++;
      const left = w.foes.filter((f) => f.kind === FOE.clamp).length;
      if (left > 1) first++;
      if (w.zones.some((z) => z.kind === ZONE.sky)) why.sky++;
      if (w.heroes[0].act === ACT.down) why.down++;
      if (left > 1 && w.zones.some((z) => z.kind === ZONE.mold && z.hp === 9)) why.mold++;
      const chin = left === 1 && w.zones.find((z) => z.kind === ZONE.plat && z.owner === 64);
      if (chin) why[chin.y < 130 ? 'champUp' : 'champDown']++;
      if (w.foes.some((f) => f.kind < FOE.lever && Math.hypot(f.x - w.heroes[0].x, f.y - w.heroes[0].y) < 90)) why.fight++;
      lives += w.events.filter((e) => e.type === 'bowl' && e.n < 0).length;
      if (w.run.phase === PHASE.over) tryAgain(w);
    }
    if (all > 3600)
      console.log(
        `  hero ${kind} seed ${seed}: ${Math.round(all / 60)} s, third ${Math.round(first / 60)}`,
        Object.entries(why)
          .map(([k, v]) => `${k} ${Math.round(v / 60)}`)
          .join(', '),
      );
    took.push(all / 60);
    third.push(first / 60);
  }
  const mean = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(0);
  const sorted = [...took].sort((a, b) => a - b);
  console.log(
    `${['JARL', 'SPIDER', 'INK', 'COACH'][kind].padEnd(6)} mean ${mean(took)} s, worst ${sorted.at(-1).toFixed(0)} s, over 60: ${took.filter((t) => t > 60).length}/${took.length}, third string ${mean(third)} s, lives ${(lives / took.length).toFixed(1)}`,
  );
}
await server.close();
