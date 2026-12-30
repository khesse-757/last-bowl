// Who does the damage when four different heroes share a fight: `node tools/shares.mjs [seeds]`. Robots play, so read it as a guide.
// Each seed is its own fight, so they run side by side in a few processes and give the same numbers as one after another.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const NAMES = ['JARL', 'SPIDER', 'INK', 'COACH'];

async function fights(seeds) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });
  const { World } = await vite.ssrLoadModule('/src/sim/world.ts');
  const { Bot } = await vite.ssrLoadModule('/src/bot/bot.ts');
  const { defaultTuning } = await vite.ssrLoadModule('/src/sim/tuning.ts');
  const out = { damage: [0, 0, 0, 0], heal: 0, ticks: 0 };
  for (const s of seeds) {
    const w = new World(s, 2, [0, 1, 2, 3], defaultTuning());
    const bots = [0, 1, 2, 3].map((i) => new Bot(i, s + i * 101));
    const hp = w.heroes.map((h) => h.hp);
    while (w.run.tick < 60 * 180 && w.run.wave < 6) {
      w.step(bots.map((b) => b.think(w)));
      out.ticks++;
      for (const e of w.events) {
        if ((e.type === 'hit' || e.type === 'gasbite') && e.who >= 0) out.damage[e.who] += e.n;
        // the healing a camp does at once, then what it does bit by bit
        if (e.type === 'heal') out.heal += e.n;
      }
      w.heroes.forEach((h, i) => {
        if (h.hp > hp[i] && h.hp - hp[i] < 2) out.heal += h.hp - hp[i];
        hp[i] = h.hp;
      });
    }
  }
  await vite.close();
  return out;
}

if (process.send) {
  process.once('message', async (seeds) => process.send(await fights(seeds), () => process.exit(0)));
} else {
  const count = Number(process.argv[2]) || 20;
  const hands = Math.min(count, Math.max(1, availableParallelism() - 2));
  const parts = await Promise.all(
    Array.from({ length: hands }, (_, k) => {
      const seeds = Array.from({ length: count }, (_, i) => i + 1).filter((s) => s % hands === k);
      return new Promise((ok, fail) => {
        const child = fork(fileURLToPath(import.meta.url));
        child.once('message', ok);
        child.once('error', fail);
        child.once('exit', (code) => code && fail(new Error(`a fight process exited with ${code}`)));
        child.send(seeds);
      });
    }),
  );
  const damage = NAMES.map((_, i) => parts.reduce((n, p) => n + p.damage[i], 0));
  const all = damage.reduce((a, b) => a + b, 0);
  const minutes = parts.reduce((n, p) => n + p.ticks, 0) / 3600;
  console.log(NAMES.map((n, i) => `${n} ${((100 * damage[i]) / all).toFixed(1)}%`).join('  '));
  console.log(
    `healing ${(parts.reduce((n, p) => n + p.heal, 0) / minutes).toFixed(0)} a minute, ${count} fights, ${minutes.toFixed(0)} minutes played`,
  );
}
