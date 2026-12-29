// Bots play the waves room and report numbers: `npm run playtest -- [runs] [first seed]`. Same seeds, same numbers.
import { createServer } from 'vite';

const [runs = 30, first = 1] = process.argv.slice(2).map(Number);
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
});
const { playWaves, CREWS } = await vite.ssrLoadModule('/src/bot/playtest.ts');

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const share = (list, test) => `${Math.round((100 * list.filter(test).length) / Math.max(1, list.length))}%`;
const rows = CREWS.map(({ name, heroes }) => {
  const all = Array.from({ length: runs }, (_, i) => playWaves(first + i, heroes));
  const downs = {};
  for (const r of all) for (const [k, n] of Object.entries(r.downs)) downs[k] = (downs[k] ?? 0) + n;
  const boss = all.filter((r) => r.reachedBoss);
  const minutes = all.reduce((n, r) => n + r.minutes, 0);
  return {
    crew: name,
    'reached boss': share(all, (r) => r.reachedBoss),
    'boss first try': share(boss, (r) => r.bossFirstTry),
    cleared: share(all, (r) => r.cleared),
    'seconds per wave': [0, 1, 2, 3, 4]
      .map((n) =>
        Math.round(mean(all.filter((r) => r.waves.length > n).map((r) => (r.waves[n + 1] ?? r.minutes * 3600) - r.waves[n])) / 60),
      )
      .join(' '),
    minutes: mean(all.map((r) => r.minutes)).toFixed(1),
    'gas per min each': Math.round(all.reduce((n, r) => n + r.gasUsed, 0) / minutes / heroes.length),
    'downs per run': (Object.values(downs).reduce((a, b) => a + b, 0) / runs).toFixed(1),
    causes:
      Object.entries(downs)
        .map(([k, n]) => `${k} ${(n / runs).toFixed(1)}`)
        .join(', ') || 'none',
    'revives per run': (all.reduce((n, r) => n + r.revives, 0) / runs).toFixed(1),
    'longest lull s': Math.max(...all.map((r) => r.quietest)).toFixed(1),
    stuck: all.filter((r) => r.stuck).length,
  };
});
console.table(rows);
await vite.close();
