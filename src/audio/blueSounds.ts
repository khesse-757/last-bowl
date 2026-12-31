import type { EventType, SimEvent } from '../sim/state';
import { BACK } from '../sim/scenes/blue/plan';
import type { Synth } from './synth';

type Player = (s: Synth, e: SimEvent, kind: number) => void;
const run = (s: Synth, notes: readonly number[], gap: number, seconds: number, gain: number, wave: OscillatorType = 'triangle'): void =>
  notes.forEach((from, i) => s.tone({ wave, from, seconds, gain, delay: i * gap }));

/** The moon talks in small wobbly sounds. The later it gets, the lower and slower they are. */
function voice(s: Synth, n: number): void {
  const mood = n >= 18 && n <= 25 ? 0.62 : n >= 7 && n < 18 ? 0.82 : 1;
  for (let i = 0; i < 11; i++) {
    const up = Math.sin(i * 2.4 + n * 1.7);
    const from = (210 + up * 70 + ((i * n) % 5) * 16) * mood;
    const delay = i * (0.085 / mood);
    s.tone({ wave: 'triangle', from, to: from * (1 + 0.28 * Math.cos(i * 1.9 + n)), seconds: 0.09 / mood, gain: 0.2, delay });
    s.tone({ wave: 'sine', from: from * 2.02, to: from * 1.7, seconds: 0.06, gain: 0.06, delay });
  }
}

/** Everything that Blue Moon does. Each warning sounds like nothing else, so you know it with your eyes on something else. */
export const BLUE_SOUNDS: Partial<Record<EventType, Player>> = {
  moontalk: (s, e) => voice(s, e.n),
  // a thin line that climbs, a click when it stops, and then all of it
  beamwarn: (s) => s.tone({ wave: 'sine', from: 520, to: 1480, seconds: 1.05, gain: 0.1 }),
  beamlock: (s) => run(s, [1760, 1760, 1760], 0.11, 0.05, 0.13, 'square'),
  beamfire: (s) => {
    s.tone({ wave: 'sawtooth', from: 1300, to: 90, seconds: 0.55, gain: 0.2 });
    s.tone({ wave: 'sine', from: 90, to: 40, seconds: 0.6, gain: 0.6 });
    s.hiss({ from: 5200, to: 900, seconds: 0.5, gain: 0.3 });
  },
  beamback: (s) => {
    run(s, [523, 784, 1047, 1568], 0.045, 0.3, 0.2);
    s.tone({ wave: 'sine', from: 2093, to: 2080, seconds: 0.9, gain: 0.12, delay: 0.1 });
  },
  wokup: (s) => {
    run(s, [392, 988, 1480], 0, 0.4, 0.1, 'sine');
    s.hiss({ from: 3200, to: 1800, seconds: 0.05, gain: 0.2, q: 5 });
  },
  gunhit: (s) => {
    s.tone({ wave: 'sine', from: 160, to: 50, seconds: 0.28, gain: 0.6 });
    s.hiss({ from: 1500, to: 300, seconds: 0.18, gain: 0.3 });
  },
  gunbreak: (s) => {
    s.tone({ wave: 'sine', from: 130, to: 26, seconds: 1, gain: 0.9 });
    s.hiss({ from: 4200, to: 120, seconds: 0.9, gain: 0.45 });
    for (let i = 0; i < 9; i++)
      s.tone({ wave: 'triangle', from: 900 - i * 80, to: 300 - i * 20, seconds: 0.07, gain: 0.14, delay: 0.1 + i * 0.05 });
  },
  rindfall: (s) => s.tone({ wave: 'triangle', from: 620, to: 90, seconds: 1.15, gain: 0.2 }),
  podfall: (s) => s.tone({ wave: 'sine', from: 900, to: 380, seconds: 0.5, gain: 0.12 }),
  moldpuff: (s) => s.hiss({ from: 260, to: 700, seconds: 1, gain: 0.3, type: 'lowpass' }),
  moldhiss: (s) => s.hiss({ from: 3800, to: 2600, seconds: 0.3, gain: 0.08, q: 3 }),
  // dry crumbs, a lot of them, falling down a staircase, and then clean air
  moldclear: (s) => {
    s.tone({ wave: 'sine', from: 190, to: 60, seconds: 0.18, gain: 0.5 });
    for (let i = 0; i < 16; i++)
      s.hiss({
        from: 5200 - i * 230,
        to: 2600 - i * 120,
        seconds: 0.035,
        gain: 0.3 - i * 0.014,
        q: 4,
        delay: 0.02 + i * 0.026 + (i % 3) * 0.008,
      });
    s.hiss({ from: 900, to: 5600, seconds: 0.5, gain: 0.16, delay: 0.1 });
    run(s, [659, 880, 1319], 0.07, 0.3, 0.13, 'sine');
  },
  moldhint: (s) => run(s, [494, 392], 0.09, 0.09, 0.1),
  // its eyes: a wet slap on a lid, a cork, a bell full of stars, and right in the pupil
  lidhit: (s) => {
    s.tone({ wave: 'sine', from: 240, to: 110, seconds: 0.12, gain: 0.4 });
    s.hiss({ from: 900, to: 400, seconds: 0.07, gain: 0.25, type: 'lowpass' });
  },
  eyepop: (s) => {
    s.tone({ wave: 'sine', from: 180, to: 900, seconds: 0.09, gain: 0.5 });
    s.tone({ wave: 'sawtooth', from: 150, to: 95, seconds: 0.5, gain: 0.25, delay: 0.09 });
    s.hiss({ from: 2600, to: 900, seconds: 0.08, gain: 0.3, delay: 0.07 });
  },
  dizzy: (s) => {
    for (let i = 0; i < 10; i++)
      s.tone({
        wave: 'sine',
        from: 1175 + Math.sin(i * 1.3) * 260,
        to: 1175 - Math.sin(i * 1.3) * 200,
        seconds: 0.13,
        gain: 0.13,
        delay: 0.1 + i * 0.09,
      });
    s.tone({ wave: 'triangle', from: 392, to: 130, seconds: 0.7, gain: 0.25 });
  },
  pupil: (s, e) => {
    s.tone({ wave: 'sine', from: 320 + e.n * 4, to: 70, seconds: 0.2, gain: 0.6 });
    s.tone({ wave: 'square', from: 1568, to: 1175, seconds: 0.08, gain: 0.12 });
  },
  // sent home: a bat, a push that was won, a ball, a card, or its own fault
  turned: (s, e) => {
    const root = [262, 262, 196, 165, 220, 294, 131][e.n] ?? 262;
    s.tone({ wave: 'sine', from: root, to: 40, seconds: 0.5, gain: 0.9 });
    s.hiss({ from: 900, to: 6500, seconds: 0.4, gain: 0.3 });
    run(s, [root * 2, root * 3, root * 4, root * 6], 0.05, 0.4, 0.16);
    if (e.n === BACK.bat) s.tone({ wave: 'square', from: 1900, to: 1500, seconds: 0.06, gain: 0.3 });
    if (e.n === BACK.card) [0.08, 0.16, 0.24].forEach((delay) => s.hiss({ from: 7000, to: 3000, seconds: 0.08, gain: 0.25, delay }));
  },
  // the last stand: knuckles, a clap as wide as a street, and a blister full of gold
  clapwarn: (s) => {
    [0, 0.12, 0.24].forEach((delay) => s.tone({ wave: 'square', from: 180, to: 120, seconds: 0.05, gain: 0.2, delay }));
    s.hiss({ from: 300, to: 1400, seconds: 1.1, gain: 0.14, delay: 0.3 });
  },
  clapped: (s) => {
    s.hiss({ from: 5200, to: 500, seconds: 0.16, gain: 0.75 });
    s.hiss({ from: 1400, to: 300, seconds: 0.5, gain: 0.25, delay: 0.05 });
    s.tone({ wave: 'sine', from: 150, to: 45, seconds: 0.3, gain: 0.8 });
  },
  blisterpop: (s) => {
    s.tone({ wave: 'sine', from: 260, to: 1250, seconds: 0.07, gain: 0.4 });
    run(s, [784, 1047, 1319], 0.045, 0.18, 0.14);
  },
  // NOW: a long breath in, and four drums that climb
  nowring: (s) => {
    s.duck(1.9);
    s.hiss({ from: 260, to: 3400, seconds: 1.75, gain: 0.2 });
    s.tone({ wave: 'sine', from: 55, to: 110, seconds: 1.75, gain: 0.3 });
  },
  drum: (s, e) => {
    const root = [82, 98, 117, 147][e.n] ?? 82;
    s.tone({ wave: 'sine', from: root * 2, to: root * 0.6, seconds: 0.3, gain: 0.8 + e.n * 0.1 });
    s.hiss({ from: 900 + e.n * 500, to: 200, seconds: 0.08, gain: 0.3 + e.n * 0.08 });
    s.tone({ wave: 'triangle', from: root * 4, seconds: 0.16, gain: 0.12 + e.n * 0.03 });
  },
  gold: (s) => {
    [294, 440, 587, 740, 880].forEach((from) => s.tone({ wave: 'triangle', from, seconds: 1.9, gain: 0.1 }));
    run(s, [1175, 1480, 1760, 2349], 0.05, 0.5, 0.12, 'sine');
    s.tone({ wave: 'sine', from: 147, to: 73, seconds: 0.5, gain: 0.8 });
  },
  // a quarter of a face, and every next one is higher and bigger
  maskbreak: (s, e) => {
    const up = 2 ** ((Math.min(4, Math.max(1, e.n)) - 1) * (4 / 12));
    s.hiss({ from: 6200, to: 300, seconds: 0.3 + e.n * 0.12, gain: 0.4 + e.n * 0.1 });
    s.tone({ wave: 'sine', from: 120, to: 28, seconds: 0.5 + e.n * 0.15, gain: 0.9 });
    [1, 1.25, 1.5, 2].forEach((k) =>
      s.tone({ wave: 'sawtooth', from: 196 * up * k, seconds: 0.35 + e.n * 0.12, gain: 0.07 + e.n * 0.015 }),
    );
    for (let i = 0; i < 6; i++)
      s.tone({ wave: 'triangle', from: 2400 - i * 190, to: 1300 - i * 90, seconds: 0.05, gain: 0.09, delay: 0.12 + i * 0.05 });
  },
  missed: (s) => run(s, [311, 262, 208], 0.13, 0.22, 0.2),
  blown: (s) => {
    s.hiss({ from: 3200, to: 180, seconds: 0.9, gain: 0.5 });
    s.tone({ wave: 'sawtooth', from: 160, to: 60, seconds: 0.8, gain: 0.2 });
  },
  // one last huge jump, and in the middle of it the whole orchestra turns over
  hugejump: (s) => {
    s.tone({ wave: 'sine', from: 90, to: 40, seconds: 0.3, gain: 0.9 });
    s.tone({ wave: 'triangle', from: 180, to: 1400, seconds: 1.1, gain: 0.25 });
    s.hiss({ from: 400, to: 5200, seconds: 1.1, gain: 0.3 });
  },
  upsidedown: (s) => {
    run(s, [523, 659, 784, 1047, 784, 659, 523, 392], 0.13, 0.4, 0.12, 'sine');
    s.tone({ wave: 'sine', from: 600, to: 80, seconds: 1.1, gain: 0.25, delay: 0.3 });
  },
  longfall: (s) => {
    s.tone({ wave: 'triangle', from: 1500, to: 220, seconds: 3, gain: 0.16 });
    s.hiss({ from: 900, to: 2600, seconds: 3, gain: 0.22 });
  },
  bowldrops: (s) => {
    s.duck(1.2);
    s.tone({ wave: 'sine', from: 1600, to: 400, seconds: 0.62, gain: 0.3 });
  },
  grabbed: (s) => {
    s.hiss({ from: 2400, to: 200, seconds: 0.12, gain: 0.7 });
    s.tone({ wave: 'sawtooth', from: 130, to: 55, seconds: 0.7, gain: 0.35 });
    s.tone({ wave: 'sine', from: 80, to: 30, seconds: 0.5, gain: 0.8 });
  },
  // the clock stops. Then a door, and somebody you know
  timestop: (s) => {
    s.duck(4);
    s.tone({ wave: 'sine', from: 900, to: 40, seconds: 0.45, gain: 0.5 });
    s.tone({ wave: 'square', from: 1760, seconds: 0.03, gain: 0.1, delay: 0.42 });
  },
  cameo: (s, e) => {
    s.hiss({ from: 1800, to: 300, seconds: 0.14, gain: 0.6 });
    s.tone({
      wave: 'square',
      from: [196, 262, 330, 220][e.n] ?? 196,
      to: [392, 523, 660, 440][e.n] ?? 392,
      seconds: 0.4,
      gain: 0.14,
      delay: 0.08,
    });
  },
  clash: (s) => {
    s.tone({ wave: 'sawtooth', from: 98, to: 104, seconds: 2.6, gain: 0.22 });
    s.hiss({ from: 1200, to: 2400, seconds: 2.6, gain: 0.16 });
  },
  push: (s, e) => s.tone({ wave: 'square', from: 220 + e.n * 7, to: 260 + e.n * 8, seconds: 0.07, gain: 0.16 }),
  // very small, and a little scared
  littleone: (s) => run(s, [330, 294, 247], 0.13, 0.16, 0.1),
  munch: (s) => [0, 0.09, 0.18].forEach((delay) => s.hiss({ from: 900, to: 300, seconds: 0.05, gain: 0.2, delay, type: 'lowpass' })),
  // the whole sky takes a breath, going down
  slamwarn: (s, e) => {
    const seconds = e.n ? 2.6 : 3.6;
    s.tone({ wave: 'sawtooth', from: 98, to: 41, seconds, gain: 0.22 });
    s.tone({ wave: 'sine', from: 196, to: 65, seconds, gain: 0.25 });
    // a clock that gets faster: this is how long you have
    for (let i = 0, at = 0.3; at < seconds; i++, at += Math.max(0.09, 0.42 - i * 0.03))
      s.tone({ wave: 'square', from: 880, to: 820, seconds: 0.03, gain: 0.07, delay: at });
  },
  skydown: (s) => {
    s.tone({ wave: 'sine', from: 110, to: 22, seconds: 1.3, gain: 1 });
    s.hiss({ from: 2400, to: 80, seconds: 1, gain: 0.6, type: 'lowpass' });
  },
  lampout: (s, e) => {
    s.tone({ wave: 'square', from: 420 - e.n * 34, to: 60, seconds: 0.12, gain: 0.12 });
    s.hiss({ from: 5200, to: 1200, seconds: 0.07, gain: 0.12 });
  },
  rattle: (s) => {
    for (let i = 0; i < 9; i++) s.hiss({ from: 2300 + (i % 3) * 500, to: 1700, seconds: 0.03, gain: 0.1, q: 6, delay: i * 0.055 });
    s.tone({ wave: 'sine', from: 48, to: 40, seconds: 0.7, gain: 0.4 });
  },
  eyeopen: (s) => {
    s.hiss({ from: 300, to: 1200, seconds: 0.35, gain: 0.25, type: 'lowpass' });
    s.tone({ wave: 'sine', from: 120, to: 240, seconds: 0.4, gain: 0.3 });
  },
  finds: (s) => {
    s.tone({ wave: 'sawtooth', from: 622, seconds: 0.5, gain: 0.12 });
    s.tone({ wave: 'sawtooth', from: 659, seconds: 0.5, gain: 0.12 });
    s.tone({ wave: 'sine', from: 62, to: 44, seconds: 0.9, gain: 0.7 });
  },
  stringgone: (s) => {
    s.tone({ wave: 'sawtooth', from: 220, to: 1300, seconds: 0.12, gain: 0.2 });
    s.tone({ wave: 'triangle', from: 1300, to: 110, seconds: 0.8, gain: 0.25, delay: 0.1 });
  },
  wallhole: (s) => {
    s.tone({ wave: 'sine', from: 120, to: 30, seconds: 0.6, gain: 0.9 });
    s.hiss({ from: 3000, to: 200, seconds: 0.5, gain: 0.5 });
    s.tone({ wave: 'sawtooth', from: 70, to: 230, seconds: 0.9, gain: 0.18 });
  },
  grunt: (s) => s.tone({ wave: 'sawtooth', from: 105, to: 150, seconds: 0.4, gain: 0.22 }),
  coocatch: (s) => run(s, [330, 440, 392, 587], 0.09, 0.14, 0.25),
  cut: (s) => {
    s.hiss({ from: 6200, to: 2400, seconds: 0.25, gain: 0.3 });
    s.tone({ wave: 'triangle', from: 260, to: 90, seconds: 0.3, gain: 0.3 });
  },
  gulp: (s) => {
    s.tone({ wave: 'sine', from: 90, to: 420, seconds: 0.34, gain: 0.7 });
    s.hiss({ from: 300, to: 1800, seconds: 0.3, gain: 0.2 });
    s.tone({ wave: 'sine', from: 300, to: 110, seconds: 0.12, gain: 0.6, delay: 0.36 });
    run(s, [523, 784, 1047, 1568], 0.05, 0.2, 0.12);
  },
  breathein: (s) => s.hiss({ from: 200, to: 3400, seconds: 0.62, gain: 0.35 }),
  lastfart: (s) => {
    for (const kind of [0, 1, 2, 3]) s.fart(kind, 2.4, 0.8);
    s.tone({ wave: 'sine', from: 100, to: 24, seconds: 1.4, gain: 1 });
  },
  moonlight: (s) => run(s, [262, 330, 392, 523, 659, 784, 1047], 0.13, 1.6, 0.1),
};
