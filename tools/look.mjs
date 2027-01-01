/* global window, document */
// A picture of any moment: `node tools/look.mjs <scene 1-8> <part> <steps> <out.png> [JS to run on the world first] [phone|desk] [heroes, like 0 or 0,1,2,3]`.
// Needs `npm run dev`. Robots play until the picture is taken.
import { chromium } from 'playwright';

const [scene, part, steps, out, code = '', size = 'phone', crew = '0'] = process.argv.slice(2);
const phone = size === 'phone';
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 720 },
  deviceScaleFactor: phone ? 2 : 1,
  hasTouch: phone,
});
page.on('pageerror', (e) => console.error('page:', e.message));
await page.goto('http://localhost:5190/?debug');
await page.waitForFunction(() => window.bowl, null, { timeout: 60000 });
await page.waitForTimeout(400);
await page.evaluate(
  async ({ scene, part, steps, code, crew }) => {
    const b = window.bowl;
    crew.forEach((hero, i) => (b.choices.seats[i] = { ...b.choices.seats[i], who: 'robot', hero }));
    document.querySelectorAll('.debug, .tune').forEach((e) => e.remove());
    await b.playScene(scene, part);
    b.show(null);
    const w = b.session.world;
    const run = code ? new Function('w', 'b', 'n', code) : () => undefined;
    // the loop of the page stands still, and time passes only here
    const step = b.step.bind(b);
    b.step = () => undefined;
    for (let n = 0; n < steps; n++) {
      run(w, b, n);
      step();
    }
  },
  { scene: +scene, part: +part, steps: +steps, code, crew: crew.split(',').map(Number) },
);
await page.waitForTimeout(250);
await page.screenshot({ path: out });
await browser.close();
