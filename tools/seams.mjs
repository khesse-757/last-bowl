// Looks for jumps between the parts of the last scene: `node tools/seams.mjs [crew: 0 or 0123] [seed]`. Prints the furthest anybody moves in one step.
import { createServer } from 'vite';

const [who = '0', seed = '1'] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { World } = await load('/src/sim/world.ts');
const { startScene } = await load('/src/sim/scenes/index.ts');
const { Bot } = await load('/src/bot/bot.ts');
const { defaultTuning } = await load('/src/sim/tuning.ts');
const { tryAgain } = await load('/src/sim/bowls.ts');
const { FIRST_SCENE } = await load('/src/sim/scenes/rooms.ts');
const { STEP } = await load('/src/sim/scenes/finale.ts');
const { PHASE } = await load('/src/sim/state.ts');
const name = (n) => Object.entries(STEP).find(([, v]) => v === n)?.[0] ?? n;

const crew = [...who].map(Number);
const w = new World(Number(seed), FIRST_SCENE + 7, crew, defaultTuning());
w.run.spice = 1;
startScene(w, 0);
const bots = crew.map((_, i) => new Bot(i, Number(seed) + i * 101));
const worst = {};
let lost = 0;
for (let n = 0; n < 60 * 900 && w.run.phase !== PHASE.done; n++) {
  const [part, bowls] = [w.run.part, w.run.bowls];
  const before = w.heroes.map((h) => [h.x, h.y]);
  w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0));
  // a new bowl puts you somewhere else on purpose
  if (w.events.some((e) => e.type === 'bowl' || e.type === 'coocatch') || w.run.bowls !== bowls) lost = 3;
  if (w.run.phase === PHASE.over) {
    tryAgain(w);
    lost = 3;
  }
  if (lost-- > 0) continue;
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    const far = Math.hypot(h.x - before[i][0], h.y - before[i][1]);
    const key = part === w.run.part ? name(part) : `${name(part)} > ${name(w.run.part)}`;
    if (far > 12.5)
      console.log(
        '  far',
        key,
        far.toFixed(1),
        'step',
        w.run.partT,
        'act',
        h.act,
        't',
        h.t,
        'from',
        before[i].map(Math.round),
        'to',
        Math.round(h.x),
        Math.round(h.y),
      );
    if (far > (worst[key]?.far ?? 0)) worst[key] = { far: Math.round(far * 10) / 10, t: w.run.partT, who: i };
  });
}
for (const [key, v] of Object.entries(worst)) console.log(key.padEnd(20), String(v.far).padStart(6), ` at step ${v.t}, hero ${v.who}`);
await server.close();
