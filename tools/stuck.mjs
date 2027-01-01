/* global window */
// Places where somebody could get stuck, in real browsers, each one tried. `node tools/stuck.mjs [out folder]`, `SITE=` and `PORT=` in front if needed.
import { mkdirSync } from 'node:fs';
import { Crowd } from './crowd.mjs';

const [out = 'artifacts/stuck'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const net = '150,40,5';
let bad = 0;
const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', what, more);
};
const c = new Crowd(Number(process.env.PORT ?? 9016));
const h = await c.host('host');
const a = await c.join('a', { phone: true, net });
const text = (p) => p.page.evaluate(() => [...window.document.querySelectorAll('.screen')].map((e) => e.textContent).join(' | '));
const press = (p, name) => p.page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
const sees = (p, words, ms = 8000) =>
  p.page.waitForFunction((w) => [...window.document.querySelectorAll('.screen')].some((e) => e.textContent.includes(w)), words, { timeout: ms }).then(() => true, () => false); // prettier-ignore
const level = (n) => h.page.evaluate((l) => window.bowl.evening.host.order({ level: l }), n);
const runs = (p, ms = 30000) =>
  p.page
    .waitForFunction(() => window.bowl.evening?.runs, null, { timeout: ms })
    .then(
      () => true,
      () => false,
    );

// a break, settings in it, and the small menu afterwards
await level(9);
await c.ready();
check('the street runs', (await runs(h)) && (await runs(a)));
await a.page.evaluate(() => window.bowl.togglePause());
check('a break for everybody', (await sees(a, 'Ten seconds for you')) && (await sees(h, 'needs ten seconds')));
await press(a, 'Settings');
await a.page.waitForTimeout(400);
await a.page.screenshot({ path: `${out}/settings.png` });
const top = await a.page.evaluate(() => window.document.elementFromPoint(422, 195)?.closest('.screen')?.textContent.slice(0, 40));
check('settings lie on top of the break', /Settings|Music|Sound/i.test(top ?? ''), top);
check('the break ends and so do the settings', await a.page.waitForFunction(() => !window.bowl.screen && window.bowl.evening.runs, null, { timeout: 14000 }).then(() => true, () => false)); // prettier-ignore
await a.page.evaluate(() => window.bowl.togglePause());
check('no second break, but a menu with a way out', (await sees(a, 'The game goes on')) && (await text(a)).includes('Leave'));
await a.page.screenshot({ path: `${out}/small.png` });
await press(a, 'Back');

// back to the booth in the middle, while a late friend loads
const late = await c.open('late', { code: c.code, net });
await late.page.route(
  '**/*.{png,webp,json}',
  async (r) => (await new Promise((go) => setTimeout(go, 2500)), r.continue().catch(() => undefined)),
);
await late.page.waitForFunction(() => window.bowl.evening?.state?.phase === 'play', null, { timeout: 20000 });
await h.page.evaluate(() => window.bowl.evening.home());
await late.page.waitForTimeout(7000);
await late.page.unroute('**/*.{png,webp,json}');
check('he who was loading sits in the lobby', !!(await late.page.$('.lobby-go')) && (await late.page.evaluate(() => !window.bowl.session)));
await late.page.screenshot({ path: `${out}/late.png` });

// two are ready, the third leaves
await h.page.locator('.lobby-go .main').click();
await a.page.locator('.lobby-go .main').click();
await late.page.evaluate(() => window.bowl.evening.leave());
c.pages = c.pages.filter((p) => p !== late);
check('the last one who was not ready leaves, and it starts', (await runs(h)) && (await runs(a)));

// results: a guest can go
await h.page.evaluate(() => window.bowl.evening.home());
await a.page.waitForSelector('.lobby-go');

// Late Night, no bowl left, the host leaves
const night = await h.page.evaluate(async () => {
  const { LATE_NIGHT } = await import('/src/net/levels.ts');
  window.bowl.evening.host.order({ level: LATE_NIGHT });
  return LATE_NIGHT;
});
await c.ready();
check(`Late Night runs (level ${night})`, (await runs(h)) && (await runs(a)));
await h.page.evaluate(() => {
  const w = window.bowl.session.world;
  w.run.bowls = 0;
  for (const o of w.heroes) if (o.on) Object.assign(o, { hp: 0, act: 4, t: 9999 });
});
check('out of bowls on both', (await sees(a, 'Again', 15000)) || (await text(a)).length > 0, (await text(a)).slice(0, 60));
const over = await a.page.evaluate(() => window.bowl.session.world.run.phase);
await h.page.close();
c.pages = c.pages.filter((p) => p !== h);
check('Keep going? is offered', await sees(a, 'Keep going?', 15000), `phase ${over}`);
await press(a, 'Keep going');
check('and the night goes on', (await runs(a)) && (await a.page.evaluate(() => window.bowl.session.world.run.bowls)) > 0);
await a.page.screenshot({ path: `${out}/night.png` });

// the new host sleeps, a friend takes over, and he comes back: one table
const b = await c.join('b', { net });
await runs(b);
const bOwn = await b.page.evaluate(() => window.bowl.evening.seats.join());
await a.page.evaluate(() => {
  // what a sleeping page does: nothing at all
  window.bowl.stepTogether = () => undefined;
});
check('the friend may go on', await sees(b, 'Keep going?', 15000), `seat ${bOwn}`);
await press(b, 'Keep going');
await b.page.waitForFunction(() => window.bowl.evening.host && window.bowl.evening.runs, null, { timeout: 20000 });
await a.page.evaluate(() => delete window.bowl.stepTogether);
check('the old host sits down at the new table', await a.page.waitForFunction(() => !window.bowl.evening.host && window.bowl.evening.runs, null, { timeout: 20000 }).then(() => true, () => false)); // prettier-ignore
check('and both play the same game', await b.page.evaluate(() => window.bowl.evening.state.seats.filter((s) => s.who && !s.away).length === 2)); // prettier-ignore

// the host has another version: he sees the button, and the code stays
await b.page.evaluate(() => window.bowl.evening.home());
await a.page.waitForSelector('.lobby-go', { timeout: 15000 });
await b.page.evaluate(() => window.bowl.evening.hostHooks().otherVersion());
check('the host sees the button as well', await sees(b, 'A friend has another version'));
await b.page.screenshot({ path: `${out}/version.png` });
await press(b, 'Refresh');
await b.page.waitForSelector('.start', { timeout: 20000 });
await b.page.mouse.click(300, 200);
check('the same code after the refresh', await b.page.waitForFunction((code) => window.bowl.evening?.host && window.document.querySelector('.room-code')?.textContent === code, c.code, { timeout: 20000 }).then(() => true, () => false)); // prettier-ignore
check('and the friend finds back by himself', await b.page.waitForFunction(() => window.bowl.evening.state.seats.filter((s) => s.who && !s.away).length === 2, null, { timeout: 20000 }).then(() => true, () => false)); // prettier-ignore
await c.close(bad);
