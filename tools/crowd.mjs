/* global window */
// Real browsers that play together, for the other tools. Needs `npm run dev`. Brings its own meeting server.
import { PeerServer } from 'peer';
import { chromium, firefox, webkit } from 'playwright';
import { WebSocketServer } from 'ws';

const KINDS = { chromium, firefox, webkit };
const DESK = { viewport: { width: 1280, height: 720 } };
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true };
export const SITE = process.env.SITE ?? 'http://localhost:5190/';

/** WebKit, as Playwright brings it, cannot make a real connection on a Mac. Its messages take this way, see `src/net/bridge.ts`. */
function bridge(port) {
  const hosts = new Map();
  let count = 0;
  new WebSocketServer({ port }).on('connection', (ws, { url }) => {
    const [, side, code] = url.split('/');
    if (side === 'host') {
      const guests = new Map();
      hosts.set(code, { ws, guests });
      ws.on('message', (data, binary) => {
        const to = guests.get(binary ? data[0] : data[0] - 65);
        if (to?.readyState === 1) to.send(binary ? data.subarray(1) : data.toString().slice(1));
      });
      ws.on('close', () => [...guests.values()].forEach((g) => g.close()));
      return;
    }
    const host = hosts.get(code);
    if (!host || host.ws.readyState !== 1) return ws.close();
    const n = count++ % 60;
    host.guests.set(n, ws);
    const mark = String.fromCharCode(65 + n);
    ws.on(
      'message',
      (data, binary) => host.ws.readyState === 1 && host.ws.send(binary ? Buffer.concat([Buffer.from([n]), data]) : mark + data),
    );
    ws.on('close', () => host.ws.readyState === 1 && host.ws.send(`${mark}gone`));
  });
}

export class Crowd {
  pages = [];
  errors = [];
  browsers = {};

  constructor(port) {
    this.port = port;
    this.server = PeerServer({ port, path: '/' });
    bridge(port + 100);
  }
  /** One more device. `net` is its weather, `hash` the code behind the `#`. */
  async open(name, { kind = 'chromium', phone = false, net = '', code = '', people = 1, more = '' } = {}) {
    const browser = (this.browsers[kind] ??= await KINDS[kind].launch(
      kind === 'chromium' ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {},
    ));
    const context = await browser.newContext(phone ? PHONE : DESK);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', (e) => this.errors.push(`${name}: ${e.message}`));
    await page.goto(
      `${SITE}?debug&meet=${this.port}&bridge=${this.port + 100}${kind === 'webkit' ? '&only' : ''}${net ? `&net=${net}` : ''}${more}${code ? `#${code}` : ''}`,
    );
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
    await one.page.getByRole('button', { name: 'Host' }).click();
    await one.page.waitForSelector('.room-code', { timeout: 20000 });
    this.code = await one.page.textContent('.room-code');
    return one;
  }
  async join(name, how = {}) {
    const one = await this.open(name, { ...how, code: this.code });
    await one.page.waitForSelector('.room-code', { timeout: 20000 }).catch(async () => {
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
  async close() {
    for (const b of Object.values(this.browsers)) await b.close();
    if (this.errors.length) console.error('ERRORS', [...new Set(this.errors)]);
    process.exit(this.errors.length ? 1 : 0);
  }
}
