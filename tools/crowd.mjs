/* global window */
// Real browsers that play together, for the other tools. Needs `npm run dev`. Brings its own meeting server.
import { PeerServer } from 'peer';
import { chromium, firefox, webkit } from 'playwright';

const KINDS = { chromium, firefox, webkit };
const DESK = { viewport: { width: 1280, height: 720 } };
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true };
export const SITE = process.env.SITE ?? 'http://localhost:5190/';

export class Crowd {
  pages = [];
  errors = [];
  browsers = {};

  constructor(port) {
    this.port = port;
    this.server = PeerServer({ port, path: '/' });
  }
  /** One more device. `net` is its weather, `hash` the code behind the `#`. */
  async open(name, { kind = 'chromium', phone = false, net = '', code = '', people = 1, more = '', wire = 0 } = {}) {
    const browser = (this.browsers[kind] ??= await KINDS[kind].launch(
      kind === 'chromium' ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {},
    ));
    const context = await browser.newContext(phone ? PHONE : DESK);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    // somebody who loaded the game last week
    if (wire) await page.route('**/src/net/config.ts*', async (r) => r.fulfill({ response: await r.fetch(), body: (await (await r.fetch()).text()).replace('WIRE = 1', `WIRE = ${wire}`) })); // prettier-ignore
    page.on('pageerror', (e) => this.errors.push(`${name}: ${e.message}`));
    await page.goto(`${SITE}?debug&meet=${this.port}${net ? `&net=${net}` : ''}${more}${code ? `#${code}` : ''}`);
    await page.waitForSelector('.start, .screen', { timeout: 30000 });
    await page.waitForTimeout(300);
    await page.mouse.click(300, 200);
    const one = { name, page, people, net };
    this.pages.push(one);
    return one;
  }
  async host(name, how) {
    const one = await this.open(name, how);
    await one.page.getByRole('button', { name: 'Play Together' }).click();
    if (one.people === 2) await one.page.getByRole('button', { name: 'Two of us here' }).click();
    await one.page.getByRole('button', { name: 'Host', exact: true }).click();
    await one.page.waitForSelector('.room-code', { timeout: 20000 });
    this.code = await one.page.textContent('.room-code');
    return one;
  }
  async join(name, how = {}) {
    const one = await this.open(name, { ...how, code: this.code });
    await one.page
      .waitForFunction(() => window.document.querySelector('.room-code') || window.bowl.evening?.state?.phase === 'play', null, {
        timeout: 20000,
      })
      .catch(async () => {
        throw new Error(`${name} never got to the table: ${await one.page.evaluate(() => [...window.document.querySelectorAll('.screen')].map((e) => e.textContent).join(' | '))} ${this.errors}`); // prettier-ignore
      });
    return one;
  }
  async ready() {
    for (const { page } of this.pages) await page.locator('.lobby-go .main').click();
    await this.until('everybody plays', () => window.bowl.session && window.bowl.evening.state.phase === 'play');
  }
  /** Until something is true on every page. */
  async until(what, test, arg = null, timeout = 30000, pages = this.pages) {
    await Promise.all(
      pages.map(({ page, name }) =>
        page.waitForFunction(test, arg, { timeout, polling: 100 }).catch(async () => {
          const state = await page.evaluate(() => JSON.stringify({ s: window.bowl.evening?.state, tick: window.bowl.session?.world.run.tick, part: window.bowl.session?.world.run.part, text: [...window.document.querySelectorAll('.screen')].map((e) => e.textContent.slice(0, 120)) })); // prettier-ignore
          throw new Error(`${name} never got to: ${what}. ${state}`);
        }),
      ),
    );
  }
  /** A bot holds the buttons of every person here, through the same door as the keyboard. */
  async bots(pages = this.pages) {
    for (const { page } of pages)
      await page.evaluate(async () => {
        const { Bot } = await import('/src/bot/bot.ts');
        const app = window.bowl;
        const bots = new Map();
        app.controls.read = () =>
          app.session && app.evening && !app.screen
            ? app.evening.seats.map((seat) => {
                if (!bots.has(seat)) bots.set(seat, new Bot(seat, seat + 5));
                return bots.get(seat).think(app.session.world);
              })
            : (app.evening?.seats.map(() => 0) ?? [0]);
      });
  }
  /** What every device thinks is going on. */
  see() {
    return Promise.all(
      this.pages.map(async ({ name, page }) => ({
        name,
        ...(await page.evaluate(() => {
          const { session: s, evening: e } = window.bowl;
          const w = s?.world;
          return {
            tick: w?.run.tick,
            part: w?.run.part,
            room: w?.run.room,
            x: w?.heroes.map((h) => (h.on ? Math.round(h.x) : null)),
            stats: e?.stats,
          };
        })),
      })),
    );
  }
  shots(out, n) {
    return Promise.all(this.pages.map(({ name, page }) => page.screenshot({ path: `${out}/${n}-${name}.png` })));
  }
  async close(bad = 0) {
    for (const b of Object.values(this.browsers)) await b.close();
    if (this.errors.length) console.error('ERRORS', [...new Set(this.errors)]);
    process.exit(this.errors.length || bad ? 1 : 0);
  }
}
