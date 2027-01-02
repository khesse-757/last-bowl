/* global document, getComputedStyle */
// Every menu at every size of the brief, with real taps: `node tools/menus.mjs <out dir> [chromium,firefox,webkit] [size,size] [menu,menu]`. Needs `npm run dev`.
// It measures what a picture can hide: small buttons, small words, things on top of each other or outside of the screen.
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const [out = 'menus', engines = 'chromium', only = '', which = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
/** The sizes of Gate 3.5, and what the bars of a browser leave of a phone. */
export const SIZES = [[548, 375], [664, 390], [750, 342], [568, 320], [667, 375], [844, 390], [932, 430], [375, 667], [390, 844], [430, 932], [1024, 768], [768, 1024], [1366, 768], [1920, 1080], [2560, 1440]]; // prettier-ignore
const tap = (name) => async (page) =>
  page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click({ timeout: 15000 });
const back = async (page) => page.locator('.screen .back').first().click({ timeout: 15000 });
const here = (what) => async (page) => page.locator(what).first().waitFor({ timeout: 20000 });
/** Each starts at the title and ends there. */
const MENUS = {
  title: [],
  play: [tap('Play')],
  levels: [tap('Play'), tap('Level Select')],
  training: [tap('Training')],
  how: [tap('Training'), tap('How to Play'), here('.how-grid')],
  drills: [tap('Training'), tap('Drills'), here('.drills')],
  arcade: [tap('Arcade')],
  machine: [tap('Arcade'), tap(/Late Night/)],
  crew: [tap('Meet Everybody'), here('.crew')],
  stink: [tap('Meet Everybody'), tap('The Stink')],
  settings: [tap('Settings')],
  together: [tap('Play Together'), here('.two-ways')],
};
/** What only comes after playing. They are put up from inside, with the same code the game uses. */
const from = (what) => async (page) => page.evaluate(what);
const INNER = {
  diploma: [from(() => globalThis.bowl.passed({ world: { run: { mark: 0, c: 0 } } }, 2)), here('.passed')],
  belt: [from(() => globalThis.bowl.passed({ world: { run: { mark: 20, c: 0 } } }, 0)), here('.belt')],
  results: [
    from(async () => {
      const a = globalThis.bowl;
      a.choices.seats.forEach((s, i) => (s.who = i ? 'robot' : 'me'));
      a.clock.begin(1, true);
      await a.playScene(7, 0, true);
      a.clock.laps = [4321, 9876, 12000, 15555, 8000, 13333, 9000, 0];
      a.clock.run = true;
      a.showResults(a.session, 8);
    }),
    here('.results'),
  ],
  score: [
    from(async () => {
      const a = globalThis.bowl;
      a.choices.seats.forEach((s, i) => (s.who = i ? 'off' : 'me'));
      a.show(null);
      await a.playMachine({ id: 'air', scene: 10 });
      const w = a.session.world;
      Object.assign(w.run, { d: 123450, c: 41, wave: 7 });
      a.machine = null;
      a.showResults(a.session, 0, 10);
    }),
    here('.results'),
  ],
  call: [from(async () => (await globalThis.bowl.practice(), globalThis.bowl.callSomebody())), here('.guests')],
  pause: [from(() => (globalThis.bowl.show(null), globalThis.bowl.togglePause())), here('.paused')],
};
const measure = (page) =>
  page.evaluate(() => {
    const bad = [];
    const root = document.querySelector('#app');
    const screen = [...document.querySelectorAll('.screen')].at(-1);
    const [w, h] = [root.clientWidth, root.clientHeight];
    // a turned page: everything as somebody sees it who holds the phone sideways
    const turned = root.classList.contains('turned');
    const flip = (r) => (turned ? { left: r.top, right: r.bottom, top: h - r.right, bottom: h - r.left, width: r.height, height: r.width } : r);
    const seen = (e) => {
      const r = flip(e.getBoundingClientRect());
      const list = e.closest('.page-body, .crew-tabs, .crew-body');
      const l = list && e !== list ? flip(list.getBoundingClientRect()) : { top: 0, bottom: h, left: 0, right: w };
      return { r, on: r.width > 0 && r.top >= l.top - 2 && r.bottom <= l.bottom + 2, half: r.width > 0 && r.bottom > l.top && r.top < l.bottom };
    };
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 30);
    const taps = [...screen.querySelectorAll('button, input, select')].map((e) => ({ e, ...seen(e) })).filter((o) => o.half);
    for (const { e, r } of taps) {
      if (r.height < 43.5) bad.push(`low ${Math.round(r.height)}: ${name(e)}`);
      if (r.width < 43.5) bad.push(`narrow ${Math.round(r.width)}: ${name(e)}`);
      if (r.left < 0 || r.right > w + 1) bad.push(`outside: ${name(e)}`);
      if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') bad.push(`words too wide: ${name(e)}`);
    }
    const whole = taps.filter((o) => o.on);
    whole.forEach((a, i) =>
      whole.slice(i + 1).forEach((b) => {
        const dx = Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right);
        const dy = Math.max(a.r.top, b.r.top) - Math.min(a.r.bottom, b.r.bottom);
        if (Math.max(dx, dy) < 7.5) bad.push(`gap ${Math.round(Math.max(dx, dy))}: ${name(a.e)} / ${name(b.e)}`);
      }),
    );
    const words = document.createTreeWalker(screen, 4);
    for (let t = words.nextNode(); t; t = words.nextNode()) {
      const e = t.parentElement;
      if (!t.data.trim() || !e.getClientRects().length) continue;
      const px = parseFloat(getComputedStyle(e).fontSize);
      if (px < 12) bad.push(`words ${px}: ${t.data.slice(0, 20)}`);
      const r = flip(e.getBoundingClientRect());
      if (r.right > w + 2 || r.left < -2) bad.push(`words outside: ${t.data.slice(0, 20)}`);
      // and words stay on the card they belong to
      const card = e.closest('button, .result, .diploma');
      if (card && card !== e) {
        const k = flip(card.getBoundingClientRect());
        if (r.right > k.right + 1 || r.left < k.left - 1 || r.bottom > k.bottom + 1 || r.top < k.top - 1) bad.push(`words off their card: ${t.data.slice(0, 20)}`);
      }
    }
    // every word keeps six pixels to the sides of the box it is in, and no two lines of words touch
    const boxed = (e) => {
      for (let o = e; o && o !== screen; o = o.parentElement) {
        const c = getComputedStyle(o);
        const filled = (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== 'transparent') || c.backgroundImage !== 'none';
        if (c.display !== 'inline' && (filled || parseFloat(c.borderLeftWidth) > 0) && !/gradient/.test(c.backgroundImage)) return o;
      }
      return null;
    };
    const lines = [];
    const nodes = document.createTreeWalker(screen, 4);
    for (let t = nodes.nextNode(); t; t = nodes.nextNode()) {
      const e = t.parentElement;
      if (!t.data.trim() || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity === '0') continue;
      if (e.closest('.more')) continue;
      const range = document.createRange();
      range.selectNodeContents(t);
      const inList = e.closest('.page-body, .crew-body, .crew-tabs');
      const { top, bottom } = inList ? flip(inList.getBoundingClientRect()) : { top: 0, bottom: 1e5 };
      for (const r of [...range.getClientRects()].map(flip)) if (r.width > 1 && r.bottom <= bottom + 1 && r.top >= top - 1) lines.push({ e, r, text: t.data.trim().slice(0, 24) });
      const box = boxed(e);
      if (!box) continue;
      const k = flip(box.getBoundingClientRect());
      const pad = e.closest('kbd') || box.tagName === 'KBD' ? 1.5 : 5.5;
      for (const r of [...range.getClientRects()].map(flip)) if (r.width > 1 && (r.left < k.left + pad || r.right > k.right - pad)) bad.push(`words at the edge ${Math.round(Math.min(r.left - k.left, k.right - r.right))}: ${t.data.trim().slice(0, 24)} in ${box.className || box.tagName}`);
    }
    lines.forEach((a, i) =>
      lines.slice(i + 1).forEach((b) => {
        // letters do not fill the whole height of their line
        const dx = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const dy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (dx > 1 && dy > Math.min(a.r.height, b.r.height) * 0.3) bad.push(`words on words: ${a.text} / ${b.text}`);
      }),
    );
    if (screen.scrollHeight > screen.clientHeight + 1) bad.push(`the screen itself is ${screen.scrollHeight - screen.clientHeight} too tall`);
    for (const list of screen.querySelectorAll('.page-body, .crew-body, .crew-tabs, .answers'))
      if (list.scrollHeight > list.clientHeight + 2 && !list.closest('.below') && getComputedStyle(list).overflowY !== 'visible') bad.push(`hidden ${list.scrollHeight - list.clientHeight}: ${list.className}`);
    return [...new Set(bad)];
  }); // prettier-ignore

const kinds = { chromium, firefox, webkit };
const wanted = Object.entries({ ...MENUS, ...INNER }).filter(([n]) => !which || which.split(',').includes(n));
const sizes = SIZES.filter(([w, h]) => !only || only.split(',').includes(`${w}x${h}`));
let wrong = 0;
for (const engine of engines.split(',')) {
  const browser = await kinds[engine].launch(engine === 'chromium' ? { args: ['--use-angle=metal', '--mute-audio'] } : {});
  const one = async ([width, height]) => {
    const phone = Math.min(width, height) < 700 || width + height === 1792;
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
    const page = await context.newPage();
    // a real full screen would be as large as this monitor, and every size would be the same one
    await page.addInitScript(() => {
      for (const way of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen', 'mozRequestFullScreen']) delete globalThis.Element.prototype[way];
    });
    page.on('pageerror', (e) => console.log(`${engine} ${width}x${height} page: ${e.message}`));
    // the upright ones are for who wants menus that turn with the phone
    await page.addInitScript(() => globalThis.localStorage.setItem('lastbowl.save.v1', JSON.stringify({ settings: { sideways: false } })));
    await page.goto('http://localhost:5190/?debug');
    await page.addStyleTag({ content: '.debug, .tune, [class*=debug] { display: none !important }' });
    await page.locator('.anywhere').click({ timeout: 30000 });
    await page.locator('.plank').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    for (const [menu, steps] of wanted) {
      try {
        for (const step of steps) await step(page);
        await page.waitForTimeout(menu === 'results' || menu === 'score' ? 2600 : menu === 'diploma' || menu === 'belt' ? 900 : menu === 'crew' || menu === 'stink' || menu === 'how' ? 700 : 250);
        const bad = await measure(page);
        const size = await page.evaluate(() => `${document.querySelector('#app').clientWidth}x${document.querySelector('#app').clientHeight}`);
        // what belongs to the game turns with it on an upright phone
        const turned = INNER[menu] && size === `${height}x${width}`;
        if (size !== `${width}x${height}` && !turned) bad.unshift(`WRONG SIZE ${size}, nothing here counts`);
        wrong += bad.length;
        if (bad.length) console.log(`${engine} ${width}x${height} ${menu}: ${bad.slice(0, 6).join(' | ')}${bad.length > 6 ? ` and ${bad.length - 6} more` : ''}`);
        await page.screenshot({ path: `${out}/${menu}-${width}x${height}-${engine}.png` });
      } catch (e) {
        wrong++;
        console.log(`${engine} ${width}x${height} ${menu}: ${e.message.split('\n')[0]}`);
      }
      if (INNER[menu]) {
        if (menu !== 'call') await page.evaluate(() => globalThis.bowl.front.title());
        continue;
      }
      for (let n = 0; n < 4 && !(await page.locator('.plank').count()); n++) await back(page);
    }
    await context.close();
  }; // prettier-ignore
  // three at a time, so the machine keeps up
  for (let n = 0; n < sizes.length; n += 3) await Promise.all(sizes.slice(n, n + 3).map(one));
  await browser.close();
}
console.log(wrong ? `${wrong} things to look at` : 'Nothing too small, covered or outside.');
