// Four simulated players on a bad network. `node tools/party.mjs [place or all] [seconds] [delay,jitter,loss%] [seed]`. Places run side by side, one process each.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { createServer } from 'vite';

const PLACES = { street: [2], shop: [4], climb: [5], roofs: [6], truck: [7], machines: [8], siege: [10, 8], breath: [10, 9], ascent: [10, 10], moon: [10, 12], inside: [10, 14], stand: [10, 16], washer: [4, 4], crop: [5, 3], coo: [6, 4], champ: [8, 2] }; // prettier-ignore
const [name = 'all', seconds = '300', weather = '150,40,5', seed = '5'] = process.argv.slice(2);

if (name === 'all' || name.includes(',')) {
  const todo = name === 'all' ? Object.keys(PLACES) : name.split(',');
  const next = () => {
    const place = todo.shift();
    if (place) spawn(process.execPath, [process.argv[1], place, seconds, weather, seed], { stdio: 'inherit' }).on('exit', next);
  };
  // half of the machine stays free for whoever works on it
  for (let n = 0; n < Math.max(2, Math.floor(availableParallelism() / 2)); n++) next();
} else {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
  const { Party } = await server.ssrLoadModule('/tests/net/party.ts');
  const [delay, jitter, loss] = weather.split(',').map(Number);
  const [room, part = 0] = PLACES[name];
  const p = new Party(Number(seed), room, part, { delay, jitter, loss: loss / 100 });
  if (process.env.WHY) {
    const last = [];
    const step = p.step.bind(p);
    p.step = () => {
      step();
      for (const e of p.host.world.events) if (e.who >= 0) last.push({ ...e, tick: p.host.world.run.tick });
      while (last.length > 400) last.shift();
    };
    for (const { guest } of p.guests)
      guest.onBig = (b) =>
        console.log(
          `  ${name} part ${guest.show.run.part} tick ${b.tick} seat ${b.seat}: ${Math.round(b.x)},${Math.round(b.y)} act ${b.was.act}>${b.now.act} air ${b.was.airMove}/${b.was.airT}>${b.now.airMove}/${b.now.airT} y ${b.was.y.toFixed(1)}>${b.now.y.toFixed(1)} vy ${b.was.vy.toFixed(1)}>${b.now.vy.toFixed(1)} ground ${b.was.grounded}>${b.now.grounded} hp ${b.was.hp.toFixed(0)}>${b.now.hp.toFixed(0)} by ${b.was.hitBy}>${b.now.hitBy} held ${b.was.held}>${b.now.held} ` +
            last
              .filter((e) => e.who === b.seat && e.tick > b.from.tick - 8 && e.tick <= b.from.tick)
              .map((e) => `${e.type}@${e.tick - b.from.tick}`)
              .join(' '),
        );
  }
  const from = performance.now();
  for (let n = 0; n < Number(seconds) * 60; n++) p.step();
  const ms = performance.now() - from;
  const g = p.guests;
  const each = (f) => g.map(f).join('/');
  console.log(
    `${name.padEnd(9)} most ${Math.max(...g.map((x) => x.guest.biggest))} bytes, unlike the host ${each((x) => x.wrong)} (${each((x) => x.far.waited)} waited), bad messages ${p.bad}, ` +
      `big corrections a minute ${each((x) => ((x.guest.bigFixes * 60) / seconds).toFixed(1))} (and ${each((x) => ((x.guest.told * 60) / seconds).toFixed(1))} by the host), early ${each((x) => x.guest.pace.early)}, ` +
      `part ${p.host.world.run.part}, ${(ms / (seconds * 60)).toFixed(2)} ms a step`,
  );
  await server.close();
}
