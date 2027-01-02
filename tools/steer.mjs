// Menus with real keys and a pretend gamepad: what a held stick, Escape, B and the remembered button do.
// node tools/steer.mjs, with the dev server on 5190
/* global window, document */
import { PeerServer } from 'peer';
import { chromium } from 'playwright';

const URL = process.env.URL ?? 'http://localhost:5190/?debug';
const browser = await chromium.launch({ args: ['--use-angle=metal', '--mute-audio'] });
let failed = 0;
const is = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(ok ? 'ok  ' : 'FAIL', what, ok ? '' : `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};

async function open(save = {}, more = '') {
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  page.on('pageerror', (e) => is('no error', e.message, ''));
  await page.addInitScript((s) => {
    if (!localStorage.getItem('lastbowl.save.v1')) localStorage.setItem('lastbowl.save.v1', JSON.stringify(s));
    const pad = { index: 0, connected: true, id: 'pad', mapping: 'standard', axes: [0, 0, 0, 0], timestamp: 0 };
    pad.buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
    window.PAD = pad;
    navigator.getGamepads = () => [pad, null, null, null];
  }, save);
  await page.goto(URL + more);
  await page.locator('.anywhere').waitFor();
  await page.waitForTimeout(400);
  const p = {
    page,
    key: async (k) => (await page.keyboard.press(k, { delay: 60 }), page.waitForTimeout(150)),
    set: (n, on) => page.evaluate(([b, v]) => void (window.PAD.buttons[b].pressed = v), [n, on]),
    stick: (x) => page.evaluate((v) => void (window.PAD.axes[0] = v), x),
    pad: async (n) => (await p.set(n, true), await page.waitForTimeout(90), await p.set(n, false), page.waitForTimeout(160)),
    focus: () => page.evaluate(() => (document.activeElement === document.body ? '' : document.activeElement.textContent)),
    click: async (name) => (await page.getByRole('button', { name, exact: true }).first().click(), page.waitForTimeout(250)),
    save: () => page.evaluate(() => JSON.parse(localStorage.getItem('lastbowl.save.v1') ?? '{}')),
    run: (f, a) => page.evaluate(f, a),
    sees: (q) => page.locator(q).count(),
    playing: () => page.waitForFunction(() => window.bowl.session && !window.bowl.screen, null, { timeout: 20000 }),
  };
  await p.key('Enter');
  await page
    .locator(more.includes('#') ? '.room-code' : '.plank')
    .first()
    .waitFor();
  return p;
}
const level = async (p, n) => {
  await p.run((k) => void window.bowl.playScene(k), n);
  await p.playing();
  await p.page.waitForTimeout(300);
};
const A = 0;
const B = 1;

const parts = ['keys', 'pad'].map((how) => async () => {
  const p = await open();
  const hold = async (on) =>
    how === 'pad' ? p.stick(on ? 1 : 0) : on ? p.page.keyboard.down('ArrowRight') : p.page.keyboard.up('ArrowRight');
  const repeats = async () => {
    for (let n = 0; n < 12; n++) {
      if (how === 'keys') await p.page.keyboard.down('ArrowRight');
      await p.page.waitForTimeout(120);
    }
  };
  const jump = () => (how === 'pad' ? p.pad(A) : p.key('Space'));
  await level(p, 2);
  await hold(true);
  await p.run(() => void ((window.bowl.session.world.run.phase = 2), window.bowl.gameOver()));
  const over = await p.run(() => document.querySelector('.over')?.textContent.includes('OUT OF RAMEN'));
  is(`${how}: game over is up`, over, true);
  await repeats();
  is(`${how}: a held direction does not reach Leave`, await p.focus(), '');
  await hold(false);
  await p.page.waitForTimeout(200);
  await hold(true);
  await p.page.waitForTimeout(80);
  await hold(false);
  is(`${how}: a new press starts on Try again`, await p.focus(), 'Try again');
  await level(p, 2);
  await hold(true);
  await p.run(() => window.bowl.showResults(window.bowl.session, 3));
  await repeats();
  is(`${how}: nor Clear the Air on the results`, ['', 'Next'].includes(await p.focus()), true);
  await hold(false);
  await jump();
  await p.page.waitForTimeout(2500);
  is(`${how}: Jump goes on to the next level`, await p.run(() => window.bowl.session.world.room.scene), 3);
  await p.page.context().close();
});

parts.push(async () => {
  const p = await open({ at: 5, run: [900, 900, 900, 900] });
  await p.key('ArrowDown');
  await level(p, 2);
  await p.key('Escape');
  is('Pause starts on Resume', await p.focus(), 'Resume');
  await p.click('Settings');
  await p.key('Escape');
  is('Escape in Settings goes back to Pause', await p.sees('.paused'), 1);
  await p.click('Settings');
  await p.pad(B);
  is('B in Settings goes back to Pause', await p.sees('.paused'), 1);
  await p.pad(B);
  is('B in Pause goes on', await p.sees('.screen'), 0);
  await p.key('Escape');
  for (let n = 0; n < 9 && (await p.focus()) !== 'Leave'; n++) await p.key(n % 2 ? 'ArrowRight' : 'ArrowDown');
  is('the arrows reach Leave', await p.focus(), 'Leave');
  await p.key('Enter');
  await p.page.waitForTimeout(600);
  await level(p, 2);
  await p.key('Escape');
  is('the next Pause starts on Resume again', await p.focus(), 'Resume');
  await p.run(() => void (window.bowl.view.ready = () => new Promise(() => undefined)));
  await p.run(() => Object.defineProperty(window.bowl.view, 'whole', { get: () => false, configurable: true }));
  await p.click('How to Play');
  await p.click('Back');
  is(
    'Back from One moment is Pause, and the game is still there',
    [await p.sees('.paused'), await p.run(() => !!window.bowl.session)],
    [1, true],
  );
  await p.page.context().close();
});
parts.push(async () => {
  const p = await open({ at: 5, run: [900, 900, 900, 900] });
  await p.click('Play');
  await p.click('Level Select');
  await p.page.locator('button', { hasText: 'kitchen' }).first().click();
  await p.playing();
  is('Level Select leaves the story alone', [(await p.save()).at, await p.run(() => window.bowl.clock.run)], [5, false]);
  await p.run(() => void window.bowl.playScene(1, 0, true));
  await p.page.locator('.story').waitFor();
  is('dinner from the start keeps the place for now', (await p.save()).at, 5);
  await p.key('ArrowRight');
  await p.key('Space');
  is('arrows and Space do not skip the pictures', await p.sees('.story'), 1);
  await p.run(() => window.bowl.goTo(window.bowl.session, 2));
  is('the second level moves it', (await p.save()).at, 2);
  await p.page.context().close();
});
parts.push(async () => {
  const p = await open();
  await p.run(() => void window.bowl.learn());
  await p.playing();
  await p.run(() => window.bowl.passed(window.bowl.session, 0));
  await p.key('Escape');
  await p.page.waitForTimeout(600);
  is('Escape on the diploma goes back to school', [await p.sees('.passed'), await p.sees('.school-foot')], [0, 1]);
  await p.page.context().close();
});
// two people online, each with nothing but a gamepad
parts.push(async () => {
  const PORT = 9391;
  PeerServer({ port: PORT, path: '/' });
  const host = await open({}, `&meet=${PORT}`);
  await host.click('Play Together');
  await host.click('Host');
  await host.page.locator('.room-code').waitFor();
  const guest = await open({}, `&meet=${PORT}#${await host.page.textContent('.room-code')}`);
  const to = async (p, want, along = 15) => {
    for (const way of [13, ...Array(8).fill(along)]) {
      if ((await p.focus()).includes(want)) return true;
      await p.pad(way);
    }
    return (await p.focus()).includes(want);
  };
  // after a click the first press only shows where you are
  await host.pad(13);
  await host.page.locator('.dinner').focus();
  await host.pad(A);
  for (let n = 0; n < 8 && !(await host.run(() => document.activeElement.tagName === 'SELECT')); n++) await host.pad(12);
  const before = await host.page.textContent('.dinner b');
  await host.pad(A);
  await host.page.waitForTimeout(300);
  const after = await host.page.textContent('.dinner b');
  is('online: A takes the next game', [before !== after, await guest.page.textContent('.dinner b')], [true, after]);
  for (const p of [host, guest]) is('online: the stick reaches Ready', await to(p, 'Ready'), true);
  for (const p of [host, guest]) await p.pad(A);
  for (const p of [host, guest]) await p.playing();
  await guest.page.waitForTimeout(1500);
  const clocks = await guest.run(() => [window.bowl.clock.run, window.bowl.clock.laps.some((n) => n > 60 * 60)]);
  is('online: a guest has a clock of his own', clocks, [false, false]);
  await guest.pad(9);
  await guest.page.locator('.veil').waitFor();
  is('online: the stick reaches Leave on the pause card', await to(guest, 'Leave'), true);
  is('online: and Go on', await to(guest, 'Go on', 14), true);
  await guest.pad(A);
  await guest.page.waitForTimeout(600);
  is('online: A goes on', await guest.sees('.veil'), 0);
  await host.page.context().close();
  await guest.page.context().close();
});

await Promise.all(parts.map((go) => go()));
await browser.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
