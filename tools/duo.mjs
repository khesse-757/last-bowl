/* global window */
// Two real browser windows play together. `node tools/duo.mjs [out folder]`, and `NET=150,40,5` in front for a bad network. Needs `npm run dev`. Brings its own meeting server.
import { mkdirSync } from 'node:fs';
import { PeerServer } from 'peer';
import { chromium } from 'playwright';

const [out = 'artifacts/duo'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const meet = Number(process.env.PORT ?? 9011);
const site = process.env.SITE ?? 'http://localhost:5190/';
const server = PeerServer({ port: meet, path: '/' });
const browser = await chromium.launch();
const open = async (name, size, hash = '') => {
  const page = await browser.newPage(size);
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => console.error(`${name}:`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.error(`${name} console:`, m.text()));
  await page.goto(`${site}?debug&meet=${meet}${process.env.NET && hash ? `&net=${process.env.NET}` : ''}${hash}`);
  await page.waitForSelector('.start, .screen', { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.mouse.click(300, 200);
  return page;
};
const phone = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true };
const a = await open('host', { viewport: { width: 1280, height: 720 } });
await a.getByRole('button', { name: 'Play Together' }).click();
await a.screenshot({ path: `${out}/1-together.png` });
await a.getByRole('button', { name: 'Host' }).click();
await a.waitForSelector('.room-code', { timeout: 15000 });
const code = await a.textContent('.room-code');
console.log('code', code);
const b = await open('guest', phone, `#${code}`);
await b.waitForSelector('.room-code', { timeout: 15000 });
await b.waitForTimeout(1200);
await b.getByRole('button', { name: 'INK' }).click();
await a.locator('.dinner').click();
await a.getByLabel('What we play').selectOption({ label: 'Late Night' });
await b.waitForTimeout(600);
await a.screenshot({ path: `${out}/2-host-lobby.png` });
await b.screenshot({ path: `${out}/3-guest-lobby.png` });
await a.getByRole('button', { name: 'Ready' }).click();
await b.getByRole('button', { name: 'Ready' }).click();
await b.waitForTimeout(700);
await b.screenshot({ path: `${out}/4-count.png` });
await b.waitForFunction(() => window.bowl.session?.world.run.tick > 60, null, { timeout: 20000 });
await a.keyboard.down('KeyD');
await b.keyboard.down('ArrowRight');
await b.waitForTimeout(900);
await a.keyboard.up('KeyD');
await b.keyboard.up('ArrowRight');
await b.waitForTimeout(3000);
const see = (p) => p.evaluate(() => ({ tick: window.bowl.session.world.run.tick, x: window.bowl.session.world.heroes.map((h) => Math.round(h.x)), foes: window.bowl.session.world.foes.length, stats: window.bowl.evening.stats })); // prettier-ignore
console.log(await see(a), await see(b));
await a.screenshot({ path: `${out}/5-host.png` });
await b.screenshot({ path: `${out}/6-guest.png` });
await browser.close();
server.close?.();
process.exit(0);
