/* global window */
// The built site, played alone: nothing may be asked of anybody else, and nothing of the online part may load. Run `npm run build` first. `node tools/quiet.mjs`
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const server = spawn('npx', ['vite', 'preview', '--port', '4199'], { stdio: 'ignore', detached: true });
await new Promise((go) => setTimeout(go, 1500));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const page = await browser.newPage();
const asked = [];
page.on('request', (r) => asked.push(r.url()));
page.on('websocket', (w) => asked.push(w.url()));
await page.addInitScript(() => {
  const Real = window.RTCPeerConnection;
  window.calls = 0;
  window.RTCPeerConnection = class extends Real {
    constructor(...a) {
      super(...a);
      window.calls++;
    }
  };
});
await page.goto('http://localhost:4199/');
await page.waitForSelector('.start, .screen');
await page.mouse.click(300, 200);
await page.getByRole('button', { name: 'Play', exact: true }).click();
await page.waitForTimeout(800);
await page.locator('.screen button.main').last().click();
await page.waitForTimeout(8000);
const online = () => asked.filter((u) => /evening|checkup|peer/i.test(u));
const others = () => asked.filter((u) => !u.startsWith('http://localhost:4199/') && !/^(data|blob):/.test(u));
console.log(
  'alone:',
  asked.length,
  'files, from other places:',
  others().length,
  'online part:',
  online().length,
  'connections:',
  await page.evaluate(() => window.calls),
);
const fine = !others().length && !online().length && !(await page.evaluate(() => window.calls));
await page.goto('http://localhost:4199/?again');
await page.waitForSelector('.start, .screen');
await page.mouse.click(300, 200);
await page.getByRole('button', { name: 'Play Together' }).click();
await page.getByRole('button', { name: 'Host', exact: true }).waitFor();
console.log('Play Together opened: online part', online().length, 'files, from other places:', others().length);
await browser.close();
process.kill(-server.pid);
process.exit(fine ? 0 : 1);
