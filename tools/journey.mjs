// Robots play Last Call: `node tools/journey.mjs [scenes] [seeds]`, such as `node tools/journey.mjs 1-8 4`.
// Every hero alone and the whole crew, each in its own process. Same seeds, same numbers. Robots prove a scene can be finished, never that it is fun.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const CREWS = [
  ['JARL', [0]],
  ['SPIDER', [1]],
  ['INK', [2]],
  ['COACH', [3]],
  ['all four', [0, 1, 2, 3]],
  // one person with three robot friends, which is how most people will play
  ['JARL +3', [0, 1, 2, 3], 14],
  ['SPIDER +3', [1, 2, 3, 0], 14],
  ['INK +3', [2, 3, 0, 1], 14],
  ['COACH +3', [3, 0, 1, 2], 14],
];

if (process.send) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });
  const { playJourney } = await vite.ssrLoadModule('/src/bot/journey.ts');
  process.on('message', (job) => {
    if (!job) return vite.close().then(() => process.exit(0));
    process.send({ ...job, scenes: playJourney(job.seed, job.heroes, job.scenes, job.robots, job.spice) });
  });
  process.send('ready');
} else {
  // `node tools/journey.mjs 1-3 6 alone 2` plays only single heroes, on Ring of Fire
  const [range = '1-8', count = '4', who = 'all', spice = '1'] = process.argv.slice(2);
  const [from, to = from] = range.split('-').map(Number);
  const scenes = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const crews = CREWS.filter((c) => who === 'all' || (c[1].length === 1) === (who === 'alone'));
  const jobs = crews.flatMap(([name, heroes, robots = 0]) =>
    Array.from({ length: Number(count) }, (_, i) => ({ name, heroes, robots, scenes, seed: i + 1, spice: Number(spice) })),
  );
  // the crew of four takes longest, so it goes first and nobody waits for it at the end
  jobs.reverse();
  const done = [];
  const hands = Math.min(jobs.length, Math.max(1, availableParallelism() - 2));
  await Promise.all(
    Array.from(
      { length: hands },
      () =>
        new Promise((ok, fail) => {
          const child = fork(fileURLToPath(import.meta.url));
          child.on('message', (m) => {
            if (m !== 'ready') done.push(m);
            child.send(jobs.shift() ?? null);
          });
          child.on('exit', (code) => (code ? fail(new Error(`a robot process exited with ${code}`)) : ok()));
        }),
    ),
  );
  for (const [name] of crews) {
    const runs = done.filter((d) => d.name === name).sort((a, b) => a.seed - b.seed);
    const cells = scenes.map((s) => {
      const all = runs.flatMap((r) => r.scenes.filter((x) => x.scene === s));
      const won = all.filter((x) => x.done);
      const mean = (k) => all.reduce((n, x) => n + x[k], 0) / Math.max(1, all.length);
      return `${s}: ${won.length}/${all.length} ${mean('seconds').toFixed(0)}s b${mean('bowls').toFixed(1)} r${mean('restarts').toFixed(1)} h${mean('hurt').toFixed(0)} m${Math.max(0, ...all.map((x) => x.most))}`;
    });
    const whole = runs.filter((r) => r.scenes.length === scenes.length && r.scenes.every((s) => s.done));
    const minutes = whole.reduce((n, r) => n + r.scenes.reduce((a, s) => a + s.seconds, 0), 0) / 60 / Math.max(1, whole.length);
    console.log(`${name.padEnd(9)} finished ${whole.length}/${runs.length}, ${minutes.toFixed(1)} min | ${cells.join(' | ')}`);
    const causes = {};
    for (const r of runs) for (const x of r.scenes) for (const [k, n] of Object.entries(x.causes)) causes[k] = (causes[k] ?? 0) + n;
    const lost = runs.map((r) => r.scenes.reduce((n, x) => n + x.bowls, 0));
    const why = Object.entries(causes)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${n}`)
      .join(', ');
    console.log(
      `          bowls lost per run ${lost.join(' ')}, least hits taken ${Math.min(...runs.map((r) => r.scenes.reduce((n, x) => n + x.hurt, 0)))} | ${why}`,
    );
    for (const r of runs)
      for (const s of r.scenes) if (!s.done) console.log(`   stuck: seed ${r.seed} scene ${s.scene} part ${s.part} at ${s.at}`);
  }
  const four = done.filter((d) => d.name === 'all four').flatMap((d) => d.scenes);
  const sum = [0, 1, 2, 3].map((i) => four.reduce((n, s) => n + s.damage[i], 0));
  const all = sum.reduce((a, b) => a + b, 0) || 1;
  console.log(
    'shares ' + ['JARL', 'SPIDER', 'INK', 'COACH'].map((n, i) => `${n} ${((100 * sum[i]) / all).toFixed(1)}%`).join('  '),
    `healing ${((four.reduce((n, s) => n + s.healed, 0) * 60) / four.reduce((n, s) => n + s.seconds, 0)).toFixed(0)} a minute`,
  );
}
