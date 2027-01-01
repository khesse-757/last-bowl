/* global window */
// Four real browsers: lobby, story, skipping together, the first chapter to its results, and on to the next. `node tools/chapter.mjs [out folder]`
import { mkdirSync } from 'node:fs';
import { Crowd } from './crowd.mjs';

const [out = 'artifacts/chapter'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const c = new Crowd(Number(process.env.PORT ?? 9012));
const net = process.env.NET ?? '150,40,5';
const host = await c.host('host');
await Promise.all([
  c.join('phone', { phone: true, net }),
  c.join('firefox', { kind: 'firefox', net }),
  c.join('safari', { kind: 'webkit', phone: true, net }),
]);
await c.until('four seats', () => window.bowl.evening.state.seats.every((s) => s.who));
const [, phone, , safari] = [...c.pages].map((p) => p.page);
await safari.getByRole('button', { name: 'COACH' }).click();
await phone.getByRole('button', { name: 'Emote' }).click();
await phone.waitForTimeout(900);
await c.shots(out, 1);
await c.ready();
await c.until('the story', () => window.document.querySelector('.story'));
console.log('everybody sees the story');
await phone.waitForTimeout(1500);
for (const { page } of c.pages) await page.getByRole('button', { name: /Skip/ }).click();
await c.until('the game', () => !window.document.querySelector('.story') && window.bowl.session.world.run.tick > 30);
console.log('everybody skipped it, and the game runs');
await c.bots();
await phone.waitForTimeout(12000);
await c.shots(out, 2);
console.log(await c.see());
// straight to the end of each place, until the chapter is over: the host's game says so, like after its last fight
const finish = () =>
  host.page.evaluate(() => {
    const w = window.bowl.session.world;
    Object.assign(w.run, { phase: 5, t: 0 });
  });
for (let places = 0; places < 4; places++) {
  const room = await host.page.evaluate(() => window.bowl.session.world.run.room);
  await finish();
  await c.until('results or the next place', (r) => window.document.querySelector('.results') || (window.bowl.session.world.run.room !== r && window.bowl.evening.runs), room); // prettier-ignore
  if (await host.page.locator('.results').count()) break;
  console.log('everybody walked on to room', await host.page.evaluate(() => window.bowl.session.world.run.room));
  await phone.waitForTimeout(3000);
}
await phone.waitForTimeout(4500);
await c.shots(out, 3);
const prizes = await Promise.all(c.pages.map(({ page }) => page.locator('.prize strong').allTextContents()));
const rows = await Promise.all(c.pages.map(({ page }) => page.locator('.result li').allTextContents()));
console.log('awards', prizes[0], 'the same everywhere:', new Set(prizes.map(String)).size === 1 && new Set(rows.map(String)).size === 1);
await host.page.getByRole('button', { name: 'Next' }).click();
await c.until('the next chapter', () => !window.document.querySelector('.results') && window.bowl.evening.runs);
await phone.waitForTimeout(3000);
console.log(await c.see());
await c.shots(out, 4);
await c.close();
