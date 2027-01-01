/* global window, document */
// A device dies, freezes or loses its internet in the middle of a fight, and nobody presses anything. `node tools/dies.mjs [dead|frozen|two|offline or all]`
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { Crowd } from './crowd.mjs';

const CASES = ['dead', 'frozen', 'two', 'offline'];
const [which = 'all'] = process.argv.slice(2);
if (which === 'all') {
  const todo = [...CASES];
  const next = () => {
    const one = todo.shift();
    if (one)
      spawn(process.execPath, [process.argv[1], one], { stdio: 'inherit' }).on('exit', (bad) => {
        if (bad) process.exitCode = 1;
        next();
      });
  };
  next();
  next();
} else {
  const c = new Crowd(9100 + CASES.indexOf(which));
  let bad = 0;
  const check = (what, ok, more = '') => {
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', `${which}:`, what, more);
  };
  const gone = (p) => (c.pages = c.pages.filter((o) => o !== p));
  /** A browser of its own, so it can die like a phone with an empty battery: without a word. */
  const own = async (name, run) => {
    const server = await chromium.launchServer({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const shared = c.browsers.chromium;
    c.browsers.chromium = await chromium.connect(server.wsEndpoint());
    const page = await run(name);
    c.browsers.chromium = shared;
    return { page, kill: () => (server.process().kill('SIGKILL'), gone(page)) };
  };
  const now = (p) => p.page.evaluate(() => ({ tick: window.bowl.session?.world.run.tick, part: window.bowl.session?.world.run.part, seats: window.bowl.evening.state?.seats, mine: window.bowl.evening.seats, host: !!window.bowl.evening.host, runs: window.bowl.evening.runs, words: [...document.querySelectorAll('.screen')].map((e) => e.textContent).join(' | ') })); // prettier-ignore
  let first = '';
  const goesOn = async (pages, from, limit) => {
    const t = Date.now();
    await c.until('a new host', (first) => window.bowl.evening.state && window.bowl.evening.state.host !== first, first, limit, pages);
    await c.until('the game goes on', (tick) => window.bowl.evening.runs && window.bowl.evening.state.hostAway === false && window.bowl.session.world.run.tick > tick + 60, from, limit, pages); // prettier-ignore
    return Date.now() - t;
  };

  const host = await own('host', (n) => c.host(n));
  const a = which === 'two' ? await own('a', (n) => c.join(n)) : { page: await c.join('a') };
  const b = which === 'offline' ? null : await c.join('b', { phone: true });
  await host.page.page.locator('.dinner').click();
  await host.page.page.getByLabel('What we play').selectOption({ label: 'Kitchen' });
  await c.ready();
  await c.until('a fight', () => window.bowl.evening.runs && window.bowl.session.world.run.tick > 240);
  await c.bots();
  await a.page.page.waitForTimeout(2500);
  const was = await now(a.page);
  first = await a.page.page.evaluate(() => window.bowl.evening.state.host);

  if (which === 'dead') {
    host.kill();
    const ms = await goesOn([a.page, b], was.tick, 30000);
    const [x, y] = [await now(a.page), await now(b)];
    check('the host died, and the two others play on', x.host && !y.host, `${ms} ms`);
    check('right where they were', x.tick >= was.tick && x.part === was.part, `step ${was.tick} to ${x.tick}`);
    check('a robot has his hero, and nobody else lost his', x.seats[0].away && x.mine[0] === 1 && y.mine[0] === 2);
    const back = await c.join('back');
    await goesOn([a.page, b, back], x.tick, 20000);
    check('he comes back by the same link', (await now(back)).mine.length === 1);
  } else if (which === 'frozen') {
    // a locked phone: nothing runs there, and nobody says goodbye
    const cdp = await host.page.page.context().newCDPSession(host.page.page);
    await cdp.send('Debugger.enable');
    await cdp.send('Debugger.pause');
    const ms = await goesOn([a.page, b], was.tick, 30000);
    check('the host is frozen, and the others play on', (await now(a.page)).host, `${ms} ms`);
    await cdp.send('Debugger.resume').catch(() => undefined);
    await cdp.send('Debugger.disable');
    const t = Date.now();
    await c.until('he sits with the others', () => !window.bowl.evening.host && window.bowl.evening.runs, null, 40000, [host.page]);
    const h = await now(host.page);
    check('he wakes up and has his hero back', h.mine[0] === 0 && !h.seats[0].away, `${Date.now() - t} ms`);
    check('and the others never stopped', (await now(a.page)).runs && (await now(b)).runs);
  } else if (which === 'two') {
    host.kill();
    a.kill();
    const ms = await goesOn([b], was.tick, 45000);
    const y = await now(b);
    check('two died at once, and the last one plays on with robots', y.host && y.seats[0].away && y.seats[1].away, `${ms} ms`);
  } else {
    // no meeting place either: this device has no internet at all
    await a.page.page.evaluate(() => {
      window.real = window.WebSocket;
      window.WebSocket = class {
        constructor() {
          setTimeout(() => this.onclose?.({}), 20);
        }
        close() {}
        send() {}
      };
    });
    host.kill();
    const ms = await goesOn([a.page], was.tick, 60000);
    check('no internet: he plays on with robots', (await now(a.page)).host, `${ms} ms`);
    await a.page.page.evaluate(() => (window.WebSocket = window.real));
    await a.page.page.waitForFunction(() => window.bowl.evening.door?.open, null, { timeout: 40000 });
    const late = await c.join('late');
    await goesOn([a.page, late], 0, 20000);
    check('the internet is back, and a friend finds him by the same code', true);
  }
  check('no errors', !c.errors.length, c.errors.join(' | '));
  await c.close(bad);
}
