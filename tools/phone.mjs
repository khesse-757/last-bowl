/* global document, requestAnimationFrame */
// A phone from the first tap to a results screen, with real touches: `node tools/phone.mjs <out dir> [chromium,webkit]`. Needs `npm run dev`.
// Started upright and started sideways. After every step it looks which way is up on the glass, and that must never change.
import { mkdirSync } from 'node:fs';
import { chromium, webkit } from 'playwright';

const [out = 'phone', engines = 'chromium,webkit'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const kinds = { chromium, webkit };
const HELD = { upright: [390, 664], sideways: [750, 342] };
let wrong = 0;

async function run(browser, engine, name) {
  const [width, height] = HELD[name];
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(() => {
    for (const way of ['requestFullscreen', 'webkitRequestFullscreen']) delete globalThis.Element.prototype[way];
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => (wrong++, console.log(`${engine} ${name}: ${e.message}`)));
  await page.goto('http://localhost:5190/?debug');
  await page.addStyleTag({ content: '.debug { display: none !important }' });
  await page.locator('.anywhere').waitFor();
  const ways = [];
  // every frame from the first tap on, not only the ones somebody looks at
  await page.evaluate(() => {
    globalThis.seen = [];
    const look = () => {
      const root = document.querySelector('#app');
      const way = `${root.clientWidth > root.clientHeight ? 'wide' : 'tall'} ${root.style.transform}`;
      if (globalThis.seen.at(-1) !== way) globalThis.seen.push(way);
      requestAnimationFrame(look);
    };
    look();
  });
  const step = async (what, act) => {
    await act();
    await page.waitForTimeout(500);
    ways.push(what);
    await page.screenshot({ path: `${out}/${engine}-${name}-${ways.length}-${what}.png` });
  };
  const tap = (text) =>
    page
      .getByRole('button', { name: text, exact: typeof text === 'string' })
      .first()
      .tap({ timeout: 15000 });
  const shown = (what) => page.locator(what).first().waitFor({ timeout: 30000 });
  await step('title', () => page.locator('.anywhere').tap());
  await step('settings', () => tap('Settings'));
  await step('back', () => tap('Back'));
  await step('together', () => tap('Play Together'));
  await step('back again', () => tap('Back'));
  await step('play', () => tap('Play'));
  await step('levels', () => tap('Level Select'));
  await step('level', () => tap(/The kitchen/).then(() => page.waitForTimeout(1500)));
  await step('pause', () => page.locator('.pause').tap());
  await step('resume', () => tap('Resume'));
  // the phone is put down and picked up again
  await step('tilted', () => page.setViewportSize({ width: 750, height: 342 }));
  await step('tilted back', () => page.setViewportSize({ width: 390, height: 664 }));
  await step('results', async () => {
    await page.evaluate(() => {
      const a = globalThis.bowl;
      a.showResults(a.session, 3);
    });
    await shown('.results');
    await page.waitForTimeout(2500);
  });
  await step('next menu', () => tap(/Menu|Level Select|Done|Next/).then(() => page.waitForTimeout(1200)));
  const seen = await page.evaluate(() => globalThis.seen);
  // turning the glass and the page together is not a turn: the picture stays where it was in his hands
  const first = name === 'upright' ? 1 : 0;
  const bad = seen.slice(first).filter((w) => !w.startsWith('wide'));
  wrong += bad.length;
  console.log(
    `${engine} ${name}: ${ways.length} steps, ${bad.length ? `TURNED: ${bad}` : 'sideways in every frame after the first tap'} (${seen.join(' > ')})`,
  );
  await context.close();
}

await Promise.all(
  engines.split(',').map(async (engine) => {
    const browser = await kinds[engine].launch(engine === 'chromium' ? { args: ['--use-angle=metal', '--mute-audio'] } : {});
    for (const name of Object.keys(HELD))
      await run(browser, engine, name).catch((e) => (wrong++, console.log(`${engine} ${name}: ${e.message.split('\n')[0]}`)));
    await browser.close();
  }),
);
console.log(wrong ? `${wrong} things to look at` : 'The picture never turned.');
