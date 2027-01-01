// How a boss fight really goes with 1, 2 and 4 people: `node tools/bosses.mjs [runs] [boss or all]`. Bots press the buttons, every crew is a process of its own.
import { spawn } from 'node:child_process';
import { createServer } from 'vite';

// room, part, kind of boss
const BOSSES = { cheese: [2, -1, 3], washer: [4, 4, 11], crop: [5, 3, 12], coo: [6, 4, 17], hog: [7, 2, 13], champ: [8, 2, 14] };
const [runs = '4', name = 'all', crew = ''] = process.argv.slice(2);

if (!crew) {
  const todo = Object.keys(BOSSES)
    .filter((b) => name === 'all' || name.split(',').includes(b))
    .flatMap((b) => ['0', '0,1', '0,1,2,3'].map((c) => [b, c]));
  const next = () => {
    const job = todo.shift();
    if (job) spawn(process.execPath, [process.argv[1], runs, ...job], { stdio: 'inherit' }).on('exit', next);
  };
  for (let n = 0; n < 6; n++) next();
} else {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
  const { World } = await server.ssrLoadModule('/src/sim/world.ts');
  const { Bot } = await server.ssrLoadModule('/src/bot/bot.ts');
  const { defaultTuning } = await server.ssrLoadModule('/src/sim/tuning.ts');
  const { startScene } = await server.ssrLoadModule('/src/sim/scenes/index.ts');
  const { spawnFoe } = await server.ssrLoadModule('/src/sim/enemies/index.ts');
  const [room, part, kind] = BOSSES[name];
  const heroes = crew.split(',').map(Number);
  const sum = { s: 0, frozen: 0, wall: 0, acts: 0, downs: 0, lives: 0, helped: 0, hurt: 0, out: 0, won: 0, over: 0, bangs: 0 };
  for (let run = 0; run < Number(runs); run++) {
    const w = new World(
      run + 3,
      room,
      [0, 1, 2, 3].map((i) => heroes[i] ?? -1),
      defaultTuning(),
    );
    if (part >= 0) startScene(w, part);
    else {
      // the street with nobody else in it
      w.run.phase = 0;
      const f = spawnFoe(w, kind, w.heroes[0].x + 150, 234);
      f.hp = f.max *= 1 + (w.crew - 1) * w.tune.waves.bossPerFriend;
    }
    const bots = heroes.map((_, i) => new Bot(i, i + 5 + run));
    let met = false;
    let was = 0;
    for (let n = 0; n < 60 * 200; n++) {
      w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0));
      const f = w.foes.find((o) => o.kind === kind && o.mode !== 7 && o.tag !== 240);
      for (const e of w.events) {
        if (e.type === 'down') sum.downs++;
        if (e.type === 'bowl' && e.n < 0) sum.lives++;
        if (e.type === 'revived') sum.helped++;
        if (e.type === 'works') sum.bangs++;
        if (e.type === 'getsout') sum.out++;
      }
      if (w.run.phase === 4 || w.run.bowls <= 0) {
        sum.over++;
        break;
      }
      if (!f) {
        if (met) {
          sum.won++;
          break;
        }
        continue;
      }
      met = true;
      sum.s++;
      if (f.freeze > 0) sum.frozen++;
      const near = w.heroes.filter((h) => h.on && Math.abs(h.x - f.x) < 80).length;
      if (near >= Math.min(2, heroes.length)) sum.wall++;
      if (f.mode !== was && (f.mode === 1 || f.mode === 8)) sum.acts++;
      was = f.mode;
    }
  }
  const min = sum.s / 3600;
  const r = Number(runs);
  console.log(
    `${name.padEnd(7)} ${heroes.length} people: ${String(Math.round(sum.s / 60 / r)).padStart(4)} s, won ${sum.won}/${r}, frozen ${String(Math.round((100 * sum.frozen) / sum.s)).padStart(2)}%, crowded ${String(Math.round((100 * sum.wall) / sum.s)).padStart(2)}%, attacks ${(sum.acts / min).toFixed(1)}/min, big bangs ${(sum.bangs / min).toFixed(0)}/min, breaks out ${(sum.out / min).toFixed(1)}/min, downs ${(sum.downs / r).toFixed(1)}, lives lost ${(sum.lives / r).toFixed(1)}, helped up ${(sum.helped / r).toFixed(1)}, out of bowls ${sum.over}`,
  );
  await server.close();
}
