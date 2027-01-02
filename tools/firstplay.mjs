/* global window, document, Element, addEventListener, dispatchEvent */
// Somebody new, from the first tap through all six lessons, with real keys, real touches or a pretend gamepad. It only watches the world for where to go.
// node tools/firstplay.mjs <touch|keys|pad> <hero 0 to 3> <width> <height> [dinner], with the dev server on 5190.
// `dinner` goes on to the first fight, and nothing is skipped. SHOTS=<folder> keeps pictures.
import { chromium } from 'playwright';
const [mode = 'touch', hero = '0', W = '667', H = '375', more = ''] = process.argv.slice(2);
const tag = `${mode}${hero}`;
const SHOTS = process.env.SHOTS;
const shot = (name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${tag}-${name}.png` }) : undefined);
const b = await chromium.launch({ args: ['--use-angle=metal', '--mute-audio'] });
const touch = mode === 'touch';
const pad = mode === 'pad';
const c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
const p = await c.newPage();
const err = [];
p.on('pageerror', (e) => err.push(e.message));
await p.addInitScript(() => {
  delete Element.prototype.requestFullscreen;
  delete Element.prototype.webkitRequestFullscreen;
});
await p.addInitScript(() =>
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '.debug,.tune,[class*=debug]{display:none!important}';
    document.head.append(s);
  }),
);
await p.goto('http://localhost:5190/?debug');
await p.locator('.anywhere').waitFor({ timeout: 30000 });
if (pad)
  await p.evaluate(() => {
    const g = {
      index: 0,
      connected: true,
      id: 'pad',
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      timestamp: 0,
    };
    window.PAD = g;
    navigator.getGamepads = () => [g, null, null, null];
    dispatchEvent(new Event('gamepadconnected'));
  });
const set = (n, on) =>
  p.evaluate(
    ([n, on]) => {
      window.PAD.buttons[n].pressed = on;
      window.PAD.buttons[n].value = +on;
    },
    [n, on],
  );
const hitPad = async (n, ms = 90) => {
  await set(n, true);
  await p.waitForTimeout(ms);
  await set(n, false);
  await p.waitForTimeout(160);
};
const PB = { jump: 0, smash: 2, shoot: 3, support: 1, special: 5, emote: +(process.env.EMOTE || 13) };
const focus = () => p.evaluate(() => document.activeElement?.textContent ?? '');
const padTo = async (want) => {
  for (let n = 0; n < 14; n++) {
    if ((await focus()).includes(want)) return;
    await hitPad(n % 5 === 4 ? 15 : 13);
  }
  console.log('pad never reached', want, 'at', await focus());
};
const t0 = Date.now();
const go = async (l) => (touch ? l.tap() : l.click());
if (pad) {
  await p.waitForTimeout(300);
  await hitPad(0);
  await p.locator('.plank').first().waitFor();
  await p.waitForTimeout(500);
  await padTo('Training');
  await hitPad(0);
  await p.locator('.school-foot').waitFor();
  await p.waitForTimeout(400);
  if (+hero) {
    const N = ['JARL', 'SPIDER', 'INK', 'COACH'];
    for (let n = 0; n < 4; n++) {
      const f = await focus();
      if (N.some((x) => f.includes(x))) break;
      await hitPad(12);
    }
    for (let n = 0; n < 8; n++) {
      const f = await focus();
      const i = N.findIndex((x) => f.includes(x));
      if (i === +hero) break;
      await hitPad(i < +hero ? 15 : 14);
    }
    await hitPad(0);
    console.log('picked', await focus());
  }
  await padTo('Learn to play');
  await shot(`page`);
  await hitPad(0);
} else {
  await go(p.locator('.anywhere'));
  await go(p.getByRole('button', { name: 'Training', exact: true }));
  await go(p.locator(`.pick-card.hero-${hero} .pick`));
  await p.waitForTimeout(200);
  await shot(`page`);
  await go(p.getByRole('button', { name: 'Learn to play' }));
}
await p.waitForFunction(() => window.bowl.session?.world.room.school);
const cdp = touch ? await c.newCDPSession(p) : null;
const KEY = { left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown' };
const layout = await p.evaluate(() => {
  const o = {};
  for (const e of document.querySelectorAll('.pad')) {
    const r = e.getBoundingClientRect();
    o[e.className.match(/pad-(\w+)/)[1]] = [r.x + r.width / 2, r.y + r.height / 2];
  }
  const k = document.querySelector('.stick').getBoundingClientRect();
  o.stick = [k.x + k.width / 2, k.y + k.height / 2];
  return o;
});
const DO = {
  jump: 'Space',
  smash: process.env.SMASH || 'KeyA',
  shoot: process.env.SHOOT || 'KeyS',
  support: 'KeyL',
  special: process.env.SPECIAL || 'KeyF',
  emote: 'KeyE',
};
let fingers = {};
const send = async (type) => {
  const pts = Object.entries(fingers).map(([id, [x, y]]) => ({ x, y, id: +id }));
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
};
let dir = '';
async function walk(d) {
  if (d === dir) return;
  if (pad) {
    await p.evaluate((d) => {
      window.PAD.axes[0] = d === 'left' ? -1 : d === 'right' ? 1 : 0;
      window.PAD.axes[1] = d === 'down' ? 1 : 0;
    }, d);
    dir = d;
    return;
  }
  if (touch) {
    const s = layout.stick;
    if (d) {
      if (!fingers[1]) {
        fingers[1] = [...s];
        await send('touchStart');
      }
      fingers[1] = [s[0] + (d === 'left' ? -40 : d === 'right' ? 40 : 0), s[1] + (d === 'down' ? 40 : 0)];
      await send('touchMove');
    } else {
      delete fingers[1];
      await send('touchEnd');
    }
  } else {
    if (dir) await p.keyboard.up(KEY[dir]);
    if (d) await p.keyboard.down(KEY[d]);
  }
  dir = d;
}
async function press(k, ms = 90) {
  if (pad) {
    await set(PB[k], true);
    await p.waitForTimeout(ms);
    await set(PB[k], false);
    return;
  }
  if (touch) {
    if (k === 'emote') {
      const at = await p.evaluate(() => {
        const q = window.bowl.hud.portrait();
        return [q.x, q.y];
      });
      fingers[2] = at;
    } else fingers[2] = layout[k];
    await send('touchStart');
    await p.waitForTimeout(ms);
    delete fingers[2];
    await send('touchEnd');
  } else {
    await p.keyboard.down(DO[k]);
    await p.waitForTimeout(ms);
    await p.keyboard.up(DO[k]);
  }
}
const look = () =>
  p.evaluate(() => {
    const w = window.bowl.session?.world;
    if (!w || document.querySelector('.passed')) return null;
    const m = w.heroes[w.me];
    const f = w.foes.find((f) => f.mode !== 9 && f.kind !== undefined);
    return {
      part: w.run.part,
      d: w.run.d,
      t: w.run.partT,
      b: w.run.b,
      c: w.run.c,
      x: m.x,
      y: m.y,
      face: m.face,
      act: m.act,
      foe: f && { x: f.x, y: f.y, mode: f.mode },
      z: w.zones.find((z) => z.kind === 0 || z.life === 60000)?.x,
      fx: w.heroes[1]?.x,
      mis: w.missiles.some((o) => Math.abs(o.x - m.x) < 110),
    };
  });
const IDS = [
  'walk',
  'shelf',
  'air',
  'bag',
  'lantern',
  'fills',
  'boost',
  'cloud',
  'red',
  'stars',
  'sock',
  'duck',
  'bug',
  'bar',
  'special',
  'help',
  'eat',
];
const seen = new Set();
const times = {};
let last = -1;
let since = Date.now();
const to = async (s, x, near) => {
  if (Math.abs(x - s.x) <= near) {
    await walk('');
    return true;
  }
  await walk(x > s.x ? 'right' : 'left');
  return false;
};
const turn = async (s, x) => {
  if (Math.sign(x - s.x) !== s.face) {
    await walk(x > s.x ? 'right' : 'left');
    await p.waitForTimeout(40);
    await walk('');
  }
};
for (let n = 0; n < 4000; n++) {
  const s = await look();
  if (!s) break;
  if (Date.now() - t0 > 100000) break;
  if (s.part === last && Date.now() - since > 14000) {
    console.log('STUCK', JSON.stringify(s));
    await shot(`stuck`);
    break;
  }
  const id = IDS[s.part];
  if (s.part !== last) {
    times[id] = ((Date.now() - t0) / 1000).toFixed(1);
    last = s.part;
    since = Date.now();
  }
  if (!seen.has(id) && s.t > (id === 'red' ? 50 : 28)) {
    seen.add(id);
    await shot(`${String(s.part).padStart(2, '0')}`);
  }
  if (s.d || !seen.has(id)) {
    await walk('');
    await p.waitForTimeout(30);
    continue;
  }
  if (id === 'walk') await to(s, 410, 8);
  else if (id === 'shelf') {
    if ((await to(s, 370, 30)) || Math.abs(s.x - 370) < 46) await press('jump', 260);
  } else if (id === 'air') {
    await press('jump', 150);
    await p.waitForTimeout(60);
    await press('jump', hero === '3' ? 600 : 150);
    await p.waitForTimeout(500);
  } else if (id === 'bag' || id === 'stars' || id === 'sock') {
    if (s.foe && (await to(s, s.foe.x, 32))) {
      await turn(s, s.foe.x);
      await press('smash');
    }
  } else if (id === 'duck') {
    if (s.mis) {
      await walk('down');
      await p.waitForTimeout(200);
    } else await walk('');
  } else if (id === 'bug') {
    if (s.mis) {
      await walk('down');
      await p.waitForTimeout(250);
    } else if (s.foe && (await to(s, s.foe.x, 32))) {
      await turn(s, s.foe.x);
      await press('smash');
    }
  } else if (id === 'lantern') {
    if (await to(s, s.foe.x, 120)) {
      await turn(s, s.foe.x);
      await press('shoot');
    }
  } else if (id === 'boost' || id === 'cloud') {
    if (id === 'cloud' && s.z !== undefined && !(await to(s, s.z, 26))) {
      await p.waitForTimeout(20);
      continue;
    }
    for (let k = 0; k < 3; k++) {
      await press('jump', 100);
      await p.waitForTimeout(90);
    }
    await p.waitForTimeout(600);
  } else if (id === 'red') {
    if (s.b && Math.abs(s.x - s.c) < 62) await walk(s.c > 280 ? 'left' : 'right');
    else await walk('');
  } else if (id === 'special') await press('special');
  else if (id === 'help') await to(s, s.fx, 12);
  else if (id === 'eat') {
    await walk('');
    if (s.act === 0) await press('emote');
    await p.waitForTimeout(300);
  }
  await p.waitForTimeout(25);
}
await p.waitForTimeout(700);
await shot(`17`);
const t1 = (Date.now() - t0) / 1000;
const dinner = p.getByRole('button', { name: 'Dinner is ready' });
let fight = 0;
if (more && (await dinner.count())) {
  if (pad) {
    await p.waitForTimeout(500);
    await hitPad(0);
  } else await go(dinner);
  // a new player looks at the whole opening: nothing is skipped
  await p
    .waitForFunction(
      () => {
        const w = window.bowl.session?.world;
        return w && w.room.scene === 1 && w.run.part >= 2;
      },
      null,
      { timeout: 150000 },
    )
    .catch((e) => console.log('no fight', e.message.split('\n')[0]));
  fight = (Date.now() - t0) / 1000;
  await p.waitForTimeout(600);
  await shot(`18`);
}
const saved = await p.evaluate(() => /"school":[1-9]/.test(localStorage['lastbowl.save.v1'] ?? ''));
const ok = saved && !err.length && (!more || fight);
console.log(ok ? 'ok  ' : 'FAIL', mode, hero, 'lessons', t1, 'fight', fight, JSON.stringify(times), err);
await b.close();
process.exit(ok ? 0 : 1);
