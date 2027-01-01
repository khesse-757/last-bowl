/* global window */
// Four real browsers play all of Blue Moon, from the siege to the last fart, on a bad network. Bots hold the buttons. `node tools/moon.mjs [out folder]`
import { mkdirSync } from 'node:fs';
import { Crowd } from './crowd.mjs';

const [out = 'artifacts/moon'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const NAMES = {
  8: 'siege',
  9: 'breath',
  10: 'climb',
  11: 'leap',
  12: 'surface',
  13: 'fall',
  14: 'inside',
  15: 'deeper',
  16: 'stand',
  17: 'last',
  18: 'dinner',
};
const c = new Crowd(Number(process.env.PORT ?? 9040));
const net = process.env.NET ?? '150,40,5';
const host = await c.host('host');
await Promise.all([
  c.join('phone', { phone: true, net }),
  c.join('firefox', { kind: 'firefox', net }),
  c.join('safari', { kind: 'webkit', phone: true, net }),
]);
await host.page.locator('.dinner').click();
await host.page.getByLabel('What we play').selectOption({ label: 'Blue Moon' });
await host.page.getByRole('button', { name: 'Mild' }).click();
await c.ready();
await c.until('the game', () => window.bowl.evening.runs && window.bowl.session.world.run.tick > 60);
await c.bots();
const from = Date.now();
const secs = () => Math.round((Date.now() - from) / 1000);
let part = 0;
let tries = 0;
while (secs() < 1200) {
  const now = await host.page.evaluate(() => ({
    part: window.bowl.session.world.run.part,
    over: !!window.bowl.evening.state.show,
    t: window.bowl.session.world.run.partT,
  }));
  if (now.over) {
    tries++;
    console.log(secs(), 's: no bowls left, somebody presses');
    await host.page.waitForTimeout(1500);
    await c.pages[1].page.locator('.screen button.main').click();
    await host.page.waitForTimeout(1000);
  }
  if (now.part !== part) {
    part = now.part;
    console.log(secs(), 's:', NAMES[part]);
    if (part === 17) break;
    await host.page.waitForTimeout(1200);
    await c.shots(out, part);
  }
  await host.page.waitForTimeout(400);
}
if (part !== 17) throw new Error(`never got there, last seen in ${NAMES[part]}`);
// everybody lets go by himself: first one, then the others
for (const { page } of c.pages) await page.evaluate(() => (window.bowl.controls.read = () => [0]));
await c.until('the last call', () => window.bowl.session.world.run.part === 17 && window.bowl.session.world.run.partT > 280);
await c.shots(out, '17a');
const press = ({ page }) => page.evaluate(() => { let n = 0; window.bowl.controls.read = () => [n++ < 4 ? 512 : 0]; }); // prettier-ignore
await press(c.pages[1]);
await host.page.waitForTimeout(1500);
await c.shots(out, '17b');
console.log('after one press, a =', await host.page.evaluate(() => window.bowl.session.world.run.a));
for (const p of c.pages) if (p !== c.pages[1]) await press(p);
await c.until('dinner', () => window.bowl.session.world.run.part === 18, null, 60000);
await c.shots(out, 18);
console.log(secs(), 's: dinner on all four.', tries, 'times without bowls');
console.log(JSON.stringify(await c.see(), null, 1));
await c.until('the ending or the results', () => window.document.querySelector('.story, .results'), null, 120000);
await host.page.waitForTimeout(1500);
await c.shots(out, 19);
console.log(secs(), 's: the ending on all four');
await c.close();
