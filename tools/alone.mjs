// Is playing alone still the same game? `node tools/alone.mjs <folder of another checkout> [steps]`. One robot plays every scene with the same seed in
// both, and every byte of the world is compared every second. Prints the first second that differs.
import { createServer } from 'vite';

const [other, steps = '5400'] = process.argv.slice(2);
if (!other) throw new Error('Which checkout? For example: git worktree add ../main origin/main');
const open = async (root) => {
  const server = await createServer({
    root,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  });
  const load = (path) => server.ssrLoadModule(path);
  const [{ World }, { Bot }, { defaultTuning }, { pack }, { startScene }] = await Promise.all(
    ['/src/sim/world.ts', '/src/bot/bot.ts', '/src/sim/tuning.ts', '/src/sim/snapshot.ts', '/src/sim/scenes/index.ts'].map(load),
  );
  return { server, World, Bot, defaultTuning, pack, startScene };
};
const games = [await open(process.cwd()), await open(other)];
const rooms = { street: [2], booth: [3], kitchen: [4], climb: [5], roofs: [6], truck: [7], block: [8], stoop: [9], cheese: [10], siege: [10, 8], ascent: [10, 10], moon: [10, 12], inside: [10, 14], stand: [10, 16] }; // prettier-ignore
let wrong = 0;
for (const [name, [room, part]] of Object.entries(rooms))
  for (const kind of [0, 1, 2, 3]) {
    const pair = games.map((g) => {
      const w = new g.World(77 + kind, room, [kind], g.defaultTuning());
      w.run.spice = 1;
      if (part) g.startScene(w, part);
      return { w, bot: new g.Bot(0, 9 + kind), g };
    });
    let n = 0;
    for (; n < Number(steps); n++) {
      for (const p of pair) p.w.step([p.bot.think(p.w), 0, 0, 0]);
      // how white somebody flashes is only a picture, and the rules never read it
      for (const p of pair) for (const f of p.w.foes) f.flash = 0;
      if (n % 60 === 0 && !Buffer.from(pair[0].g.pack(pair[0].w)).equals(Buffer.from(pair[1].g.pack(pair[1].w)))) break;
    }
    if (n < Number(steps)) wrong++;
    if (n < Number(steps))
      console.log(`${name} ${['JARL', 'SPIDER', 'INK', 'COACH'][kind]}: differs after ${n / 60} s, in part ${pair[0].w.run.part}`);
  }
console.log(`${Object.keys(rooms).length * 4 - wrong} of ${Object.keys(rooms).length * 4} games are the same, byte for byte`);
for (const g of games) await g.server.close();
