/* global window, AnalyserNode */
// How loud each vibe is under a real fight: `node tools/loud.mjs [seconds]`. Needs `npm run dev`.
// Four robots fight, and the music and the effects are measured apart, in the band where hits and warnings live (1 to 5 kHz).
// "Over" is how often the music is louder there than an effect that is playing.
import { chromium } from 'playwright';

const seconds = Number(process.argv[2] ?? 12);
const FIGHTS = [
  ['street', 1, 2],
  ['kitchen', 2, 0],
  ['roofs', 4, 0],
  ['truck', 5, 1],
  ['boss', 6, 2],
  ['moon', 8, 15],
];
const browser = await chromium.launch({ args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const measure = async (vibe, [name, scene, part]) => {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto('http://localhost:5190/?debug');
  await page.waitForFunction(() => window.bowl, null, { timeout: 60000 });
  await page.mouse.click(300, 180);
  const out = await page.evaluate(
    async ({ vibe, scene, part, seconds }) => {
      const b = window.bowl;
      b.settings.vibe = vibe;
      b.applySettings();
      [0, 1, 2, 3].forEach((hero, i) => (b.choices.seats[i] = { hero, who: 'robot' }));
      await b.playScene(scene, part);
      b.show(null);
      const ears = (node) => {
        const a = new AnalyserNode(node.context, { fftSize: 2048, smoothingTimeConstant: 0 });
        node.connect(a);
        const bins = new Float32Array(a.frequencyBinCount);
        const hz = node.context.sampleRate / 2048;
        return () => {
          a.getFloatFrequencyData(bins);
          let sum = 0;
          for (let i = Math.round(1000 / hz); i < 5000 / hz; i++) sum += 10 ** (bins[i] / 10);
          return 10 * Math.log10(sum + 1e-12);
        };
      };
      for (let t = 0; t < 100 && !b.music.inside.player?.song; t++) await new Promise((go) => setTimeout(go, 50));
      await new Promise((go) => setTimeout(go, 1500));
      const [band, hits] = [ears(b.music.inside.out), ears(b.synth.buses.effects)];
      const rows = [];
      for (let t = 0; t < seconds * 20; t++) {
        rows.push([band(), hits()]);
        await new Promise((go) => setTimeout(go, 50));
      }
      return { rows, song: b.music.inside.player.song };
    },
    { vibe, scene, part, seconds },
  );
  await page.close();
  const at = (list, q) => [...list].sort((x, y) => x - y)[Math.floor(list.length * q)];
  const heard = out.rows.filter((r) => r[1] > -60);
  return {
    vibe,
    place: name,
    song: out.song,
    music: at(out.rows.map((r) => r[0]), 0.5).toFixed(1),
    hits: heard.length ? at(heard.map((r) => r[1]), 0.5).toFixed(1) : '-',
    over: `${Math.round((heard.filter((r) => r[0] > r[1]).length / Math.max(1, heard.length)) * 100)} %`,
  }; // prettier-ignore
};
const rows = [];
// four at a time, so the machine keeps up
for (let n = 0; n < FIGHTS.length; n += 2)
  rows.push(...(await Promise.all(FIGHTS.slice(n, n + 2).flatMap((fight) => ['lofi', 'arcade'].map((vibe) => measure(vibe, fight))))));
console.table(rows);
await browser.close();
