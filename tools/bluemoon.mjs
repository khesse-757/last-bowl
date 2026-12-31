// Robots play Blue Moon: `node tools/bluemoon.mjs [seeds] [spice] [plain] [from part] [JARL|SPIDER|INK|COACH|ALL]`. Name one crew to run them side by side. `plain` takes the woks and curds away, so they can only hit and shoot.
import { createServer } from 'vite';

const [seeds = '3', spice = '1', plain = '', from = '8', only = ''] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { World } = await load('/src/sim/world.ts');
const { startScene } = await load('/src/sim/scenes/index.ts');
const { Bot } = await load('/src/bot/bot.ts');
const { defaultTuning } = await load('/src/sim/tuning.ts');
const { tryAgain } = await load('/src/sim/bowls.ts');
const { FIRST_SCENE } = await load('/src/sim/scenes/rooms.ts');
const { STEP } = await load('/src/sim/scenes/finale.ts');
const { CAUSE, FOE, PHASE } = await load('/src/sim/state.ts');
const cause = (n) => Object.entries({ ...FOE, ...CAUSE }).find(([, v]) => v === n)?.[0] ?? n;
const name = (n) => Object.entries(STEP).find(([, v]) => v === n)?.[0] ?? n;

for (const [who, crew, robots] of [
  ['JARL', [0], 0],
  ['SPIDER', [1], 0],
  ['INK', [2], 0],
  ['COACH', [3], 0],
  ['ALL 4', [0, 1, 2, 3], 0],
]) {
  if (!who.startsWith(only)) continue;
  for (let seed = 1; seed <= Number(seeds); seed++) {
    const w = new World(seed, FIRST_SCENE + 7, crew, defaultTuning());
    Object.assign(w.run, { robots, spice: Number(spice) });
    startScene(w, Number(from));
    const bots = crew.map((_, i) => new Bot(i, seed + i * 101));
    // every robot starts a little later, or six seeds are one and the same run
    for (let n = 0; n < seed * 23; n++) w.step([0, 0, 0, 0]);
    const times = {},
      lost = {},
      lostIn = {},
      did = {};
    let bowls = 0,
      over = 0,
      n = 0;
    for (; n < 60 * 720 && w.run.part < STEP.dinner; n++) {
      if (plain) {
        w.foes = w.foes.filter((f) => f.kind !== FOE.wok);
        w.missiles = w.missiles.filter((m) => m.kind !== 11);
      }
      const part = name(w.run.part);
      w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0));
      times[part] = (times[part] ?? 0) + 1;
      for (const e of w.events) {
        if (e.type === 'bowl' && e.n < 0) {
          bowls++;
          lost[cause(-e.n)] = (lost[cause(-e.n)] ?? 0) + 1;
          lostIn[part] = (lostIn[part] ?? 0) + 1;
        }
        if (['beamfire', 'beamback', 'gunbreak', 'stringgone', 'coocatch', 'moldclear', 'skydown'].includes(e.type))
          did[e.type] = (did[e.type] ?? 0) + 1;
        if (e.type === 'over') over++;
      }
      if (w.run.phase === PHASE.over) tryAgain(w);
    }
    const t = Object.entries(times)
      .map(([k, v]) => `${k} ${Math.round(v / 60)}`)
      .join(', ');
    console.log(
      `${who.padEnd(6)} ${w.run.part >= STEP.dinner ? 'won ' : 'STUCK'} ${(n / 60).toFixed(0)}s lives ${bowls} over ${over} | ${t} | lost ${JSON.stringify(lost)} in ${JSON.stringify(lostIn)} | ${JSON.stringify(did)}`,
    );
  }
}
await server.close();
