/* global window, requestAnimationFrame */
// How it feels for one guest: frames a second, trip, corrections in a minute. `node tools/feel.mjs [level] [seconds] [net]`. Needs `npm run dev`.
import { Crowd } from './crowd.mjs';

const [level = 'Late Night', seconds = '30', net = '150,40,5'] = process.argv.slice(2);
const c = new Crowd(Number(process.env.PORT ?? 9030));
const host = await c.host('host');
await c.join('guest', { phone: (process.env.KIND ?? 'chromium') !== 'firefox', kind: process.env.KIND ?? 'chromium', net });
await host.page.locator('.dinner').click();
await host.page.getByLabel('What we play').selectOption({ label: level });
await c.ready();
await c.until('the game', () => window.bowl.evening.runs || window.document.querySelector('.story'));
if (await host.page.locator('.story').count()) for (const p of c.pages) await p.page.getByRole('button', { name: /Skip/ }).click();
await c.until('the game', () => window.bowl.evening.runs && window.bowl.session.world.run.tick > 60);
await c.bots();
const measure = ({ seconds }) =>
  new Promise((done) => {
    const g = window.bowl.evening.guest?.guest;
    const from = { t: performance.now(), tick: window.bowl.session.world.run.tick, big: g?.bigFixes, told: g?.told };
    const why = [];
    if (g) g.onBig = (b) => why.push(`act ${b.was.act}>${b.now.act} ${Math.round(b.x)},${Math.round(b.y)} after ${b.steps}`);
    let frames = 0;
    const frame = () => {
      frames++;
      const s = (performance.now() - from.t) / 1000;
      if (s < seconds) return requestAnimationFrame(frame);
      done({ fps: Math.round(frames / s), steps: Math.round((window.bowl.session.world.run.tick - from.tick) / s), big: g && g.bigFixes - from.big, told: g && g.told - from.told, stats: window.bowl.evening.stats, why }); // prettier-ignore
    };
    requestAnimationFrame(frame);
  });
console.log(JSON.stringify(await Promise.all(c.pages.map((p) => p.page.evaluate(measure, { seconds: Number(seconds) }))), null, 1));
await c.close();
