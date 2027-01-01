/* global window, document */
// Real browsers that come and go: dropping out in the middle of a boss and coming back, a late friend, a hidden host, a host who is gone,
// another version, a wrong code, a full room, two people on one device. `node tools/leave.mjs [out folder]`
import { mkdirSync } from 'node:fs';
import { Crowd } from './crowd.mjs';

const [out = 'artifacts/leave'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const net = process.env.NET ?? '150,40,5';
const c = new Crowd(Number(process.env.PORT ?? 9080));
let bad = 0;
const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', what, more);
};
const state = (p) => p.page.evaluate(() => window.bowl.evening.state);
const words = (p) => p.page.evaluate(() => [...document.querySelectorAll('.screen')].map((e) => e.textContent).join(' | '));
const gone = (p) => (c.pages = c.pages.filter((o) => o !== p));
const shot = (p, n) => p.page.screenshot({ path: `${out}/${n}.png` });

// two people on the host's laptop, two phones
const host = await c.host('host', { people: 2 });
const a = await c.join('a', { phone: true, net });
const b = await c.join('b', { phone: true, net });
check('two on one device have two seats', JSON.stringify(await host.page.evaluate(() => window.bowl.evening.seats)) === '[0,1]');
await shot(host, 'lobby-two');
await b.page.getByRole('button', { name: 'SPIDER' }).click();
const five = await c.open('five', { phone: true, code: c.code });
await five.page.getByText('The booth is full').waitFor();
check('a full room says so, with one button', (await five.page.locator('.screen button').count()) === 1, await words(five));
await shot(five, 'full');
await five.page.context().close();
gone(five);
const lost = await c.open('lost', { phone: true, code: c.code === 'AAAA' ? 'BBBB' : 'AAAA' });
await lost.page.getByText('Nobody at that table').waitFor();
check('a wrong code says so, with one button', (await lost.page.locator('.screen button').count()) === 1, await words(lost));
await shot(lost, 'wrong');
await lost.page.context().close();
gone(lost);

await host.page.locator('.dinner').click();
await host.page.getByLabel('What we play').selectOption({ label: 'Blue Moon' });
await c.ready();
await c.until('the boss', () => window.bowl.evening.runs && window.bowl.session.world.run.tick > 200);
await c.bots();
const masks = await host.page.evaluate(() => window.bowl.session.world.run.people);
check('the two on the laptop share a screen, nobody else does', masks === 3, masks);

// B's phone dies
let t = Date.now();
await b.page.context().close();
gone(b);
await host.page.waitForFunction(() => window.bowl.evening.host.robots.includes(3));
check('a robot within three seconds', Date.now() - t < 3000, `${Date.now() - t} ms`);
await a.page.waitForTimeout(500);
await shot(a, 'left');
t = Date.now();
const again = await c.join('again', { phone: true, net });
await c.until('everybody plays', () => window.bowl.evening.runs && window.bowl.session?.world.run.tick > 60);
check(
  'back by the same link, in the middle of the boss',
  (await state(again)).seats[3].hero === 1 && (await again.page.evaluate(() => window.bowl.evening.seats[0])) === 3,
  `${Date.now() - t} ms with loading the page`,
);
await c.bots([again]);

// the host looks at another tab
const hide = (on) => host.page.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on); // prettier-ignore
await hide(true);
await a.page.getByText('Waiting for the host').waitFor();
const was = await a.page.evaluate(() => window.bowl.session.world.run.tick);
await a.page.waitForTimeout(1200);
check('the host looks away: everybody waits', (await a.page.evaluate(() => window.bowl.session.world.run.tick)) - was < 30, await words(a));
await shot(a, 'away');
await hide(false);
await c.until('it goes on', () => window.bowl.evening.runs);
check('and it goes on', true);

// a break
await a.page.evaluate(() => window.bowl.evening.pause(true));
await host.page.getByText('needs ten seconds').waitFor();
await shot(a, 'break');
await a.page.getByRole('button', { name: 'Go on' }).click();
await c.until('the break is over', () => window.bowl.evening.runs);
check('a break, and back', true);

// the host is gone for good
const part = await host.page.evaluate(() => window.bowl.session.world.run.part);
await host.page.context().close();
gone(host);
await a.page.getByText('Keep going?').waitFor({ timeout: 15000 });
await shot(a, 'keep-going');
t = Date.now();
await a.page.getByRole('button', { name: 'Keep going' }).click();
await c.until('a new host', () => window.bowl.evening.runs && window.bowl.session.world.run.tick > 30, null, 40000);
const now = await state(a);
check('somebody else goes on, both are there, robots for the two who left', now.seats[2].who && !now.seats[2].away && !now.seats[3].away && now.seats[0].away && now.seats[1].away, `${Date.now() - t} ms`); // prettier-ignore
check('at the last checkpoint', (await a.page.evaluate(() => window.bowl.session.world.run.part)) <= part);
await a.page.waitForTimeout(1500);
await c.shots(out, 'new-host');
console.log(JSON.stringify((await c.see()).map(({ name, x, stats }) => ({ name, x, stats }))));

// somebody new, by the same code, with an old version and then with the right one
const old = await c.open('old', { phone: true, code: c.code, wire: 2 });
await old.page.getByText('There is a newer bowl').waitFor({ timeout: 20000 });
check('another version', (await old.page.locator('.screen button').count()) === 1, await words(old));
await shot(old, 'version');
await old.page.context().close();
gone(old);
const late = await c.join('late', { phone: true, net });
await c.until('the late one plays', () => window.bowl.evening.runs && window.bowl.session?.world.run.tick > 60, null, 30000, [late]);
check('a late friend sits down in the middle, with the same code', (await state(late)).seats.filter((s) => s.who && !s.away).length === 3);
console.log(bad ? `${bad} WRONG` : 'all of it works');
await c.close(bad);
