import type { EventType, SimEvent } from '../sim/state';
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
  moldclear: (s) => {
    s.hiss({ from: 700, to: 4200, seconds: 0.35, gain: 0.2 });
    run(s, [659, 880], 0.08, 0.14, 0.12);
  },
  // very small, and a little scared
  littleone: (s) => run(s, [330, 294, 247], 0.13, 0.16, 0.1),
  munch: (s) => [0, 0.09, 0.18].forEach((delay) => s.hiss({ from: 900, to: 300, seconds: 0.05, gain: 0.2, delay, type: 'lowpass' })),
  // the whole sky takes a breath, going down
  slamwarn: (s) => {
    s.tone({ wave: 'sawtooth', from: 98, to: 41, seconds: 1.8, gain: 0.22 });
    s.tone({ wave: 'sine', from: 196, to: 65, seconds: 1.8, gain: 0.25 });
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
  breathein: (s) => s.hiss({ from: 200, to: 3400, seconds: 0.62, gain: 0.35 }),
  lastfart: (s) => {
    for (const kind of [0, 1, 2, 3]) s.fart(kind, 2.4, 0.8);
    s.tone({ wave: 'sine', from: 100, to: 24, seconds: 1.4, gain: 1 });
  },
  moonlight: (s) => run(s, [262, 330, 392, 523, 659, 784, 1047], 0.13, 1.6, 0.1),
};
