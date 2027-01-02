import { FOE, FREE, HERO, MISSILE, type EventType, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { BLUE_SOUNDS } from './blueSounds';
import { CANNONS } from './cannons';
import type { Synth } from './synth';

type Player = (s: Synth, e: SimEvent, kind: number) => void;

const chord = (s: Synth, notes: readonly number[], gap: number, gain = 0.14) =>
  notes.forEach((from, i) => s.tone({ from, seconds: 0.16, gain, delay: i * gap }));

type Cue = (s: Synth, kind?: number) => void;

/** The way up to each signature: JARL's bricks, SPIDER's engine, INK's breath, COACH's cards. */
const SIGNS: readonly Cue[] = [
  (s) => {
    for (let i = 0; i < 12; i++) s.tone({ from: 420 + i * 45, to: 300 + i * 40, seconds: 0.05, gain: 0.13, delay: 0.05 + i * 0.062 });
    s.hiss({ from: 5000, to: 900, seconds: 0.3, gain: 0.35, delay: 0.92 });
    s.tone({ wave: 'sawtooth', from: 1400, to: 90, seconds: 0.25, gain: 0.14, delay: 0.92 });
    s.hiss({ from: 300, to: 1600, seconds: 0.3, gain: 0.2, delay: 1.26 });
  },
  (s) => {
    s.tone({ wave: 'sawtooth', from: 70, to: 260, seconds: 0.5, gain: 0.2 });
    s.tone({ wave: 'sawtooth', from: 110, to: 330, seconds: 0.35, gain: 0.2, delay: 0.5 });
    s.hiss({ from: 900, to: 3200, seconds: 0.7, gain: 0.12, delay: 0.1 });
    s.tone({ from: 300, to: 900, seconds: 0.3, gain: 0.1, delay: 0.9 });
  },
  (s) => {
    for (let i = 0; i < 6; i++) s.hiss({ from: 500, to: 200, seconds: 0.05, gain: 0.14, delay: i * 0.1, type: 'lowpass' });
    s.hiss({ from: 300, to: 4200, seconds: 0.45, gain: 0.24, delay: 0.64, q: 2 });
    chord(s, [220, 277, 330, 440], 0.1, 0.12);
  },
  (s) => {
    s.tone({ wave: 'sine', from: 1760, seconds: 0.08, gain: 0.1, delay: 0.25 });
    for (let i = 0; i < 9; i++) s.hiss({ from: 2400 + i * 180, to: 1500, seconds: 0.05, gain: 0.12, q: 3, delay: 0.42 + i * 0.07 });
  },
  // Open Road: it comes from far away, then two twists of the wrist in the air
  (s) => {
    s.tone({ wave: 'sawtooth', from: 48, to: 120, seconds: 0.36, gain: 0.2 });
    for (const [delay, to] of [
      [0.38, 210],
      [0.56, 290],
    ] as const) {
      s.tone({ wave: 'sawtooth', from: 78, to, seconds: 0.17, gain: 0.22, delay });
      s.tone({ wave: 'square', from: 117, to: to * 1.5, seconds: 0.15, gain: 0.07, delay });
    }
    s.tone({ wave: 'sawtooth', from: 300, to: 90, seconds: 0.25, gain: 0.16, delay: 0.76 });
  },
];

const boom = (s: Synth, from: number, seconds: number, gain: number) => s.tone({ wave: 'sine', from, to: 28, seconds, gain });

const FINISHES: readonly Cue[] = [
  (s) => {
    boom(s, 150, 0.8, 0.9);
    s.hiss({ from: 5200, to: 160, seconds: 0.7, gain: 0.5 });
    for (let i = 0; i < 7; i++) s.tone({ from: 260 - i * 18, to: 70, seconds: 0.07, gain: 0.16, delay: 0.05 + i * 0.05 });
  },
  (s) => {
    boom(s, 190, 0.4, 0.8);
    s.hiss({ from: 900, to: 4200, seconds: 0.8, gain: 0.34 });
    s.tone({ from: 700, to: 180, seconds: 0.7, gain: 0.12 });
  },
  (s) => {
    boom(s, 120, 0.9, 0.8);
    chord(s, [440, 554, 659, 880, 1109], 0.03, 0.2);
    s.hiss({ from: 400, to: 5200, seconds: 0.8, gain: 0.34 });
  },
  (s, kind = 3) => {
    s.fart(kind, 2.2, 1);
    boom(s, 90, 1, 0.8);
    chord(s, [392, 587, 784, 1175], 0.04, 0.2);
  },
  (s) => {
    boom(s, 140, 0.8, 0.85);
    s.hiss({ from: 3600, to: 240, seconds: 0.4, gain: 0.34 });
    s.tone({ wave: 'sawtooth', from: 70, to: 380, seconds: 0.6, gain: 0.2, delay: 0.05 });
    chord(s, [220, 330, 440, 660], 0.04, 0.14);
  },
];

/** Everybody sounds different right before they do something about you. */
const READY: Readonly<Record<number, (s: Synth) => void>> = {
  [FOE.bug]: (s) => [0, 0.09].forEach((delay) => s.tone({ wave: 'square', from: 180, to: 150, seconds: 0.04, gain: 0.16, delay })),
  [FOE.raccoon]: (s) =>
    [620, 780, 700].forEach((f, i) => s.tone({ wave: 'triangle', from: f, to: f * 1.3, seconds: 0.05, gain: 0.14, delay: i * 0.06 })),
  [FOE.rat]: (s) => s.tone({ wave: 'sine', from: 1200, to: 1190, seconds: 0.3, gain: 0.14 }),
  [FOE.duster]: (s) =>
    [0, 1, 2, 3, 4].forEach((i) => s.hiss({ from: 700 + i * 160, to: 300, seconds: 0.04, gain: 0.22, delay: i * 0.055 })),
  [FOE.washer]: (s) =>
    [90, 120, 90, 140].forEach((f, i) => s.tone({ wave: 'square', from: f, to: f * 0.9, seconds: 0.1, gain: 0.2, delay: i * 0.12 })),
  [FOE.crop]: (s) => [0, 1, 2, 3, 4, 5].forEach((i) => s.hiss({ from: 260 + i * 60, to: 160, seconds: 0.07, gain: 0.34, delay: i * 0.08 })),
  // an engine that wants to be noticed
  [FOE.hog]: (s) =>
    [60, 74, 92, 120].forEach((f, i) => s.tone({ wave: 'sawtooth', from: f, to: f * 1.5, seconds: 0.16, gain: 0.26, delay: i * 0.13 })),
  [FOE.champ]: (s) =>
    [98, 98, 147].forEach((f, i) => s.tone({ wave: 'sawtooth', from: f, to: f * 1.1, seconds: 0.11, gain: 0.24, delay: i * 0.12 })),
  [FOE.moon]: (s) =>
    [73, 69].forEach((f, i) => s.tone({ wave: 'sawtooth', from: f, to: f * 0.8, seconds: 0.3, gain: 0.3, delay: i * 0.2 })),
  [FOE.coo]: (s) =>
    [180, 230, 190].forEach((f, i) => s.tone({ wave: 'triangle', from: f, to: f * 1.12, seconds: 0.16, gain: 0.35, delay: i * 0.13 })),
  [FOE.porta]: (s) => s.tone({ wave: 'sawtooth', from: 240, to: 520, seconds: 0.3, gain: 0.12 }),
  [FOE.dog]: (s) => s.tone({ wave: 'triangle', from: 520, to: 380, seconds: 0.25, gain: 0.16 }),
  [FOE.flies]: (s) => s.tone({ wave: 'sawtooth', from: 210, to: 420, seconds: 0.4, gain: 0.1 }),
};

/** What each event sounds like. Bigger hits are lower, longer and louder. */
const PLAYERS: Partial<Record<EventType, Player>> = {
  ...BLUE_SOUNDS,
  // a thought: two soft bells. A lie: the same two, sour. The truth: three, and the last one is wide awake
  paper: (s) => [0, 0.07].forEach((delay) => s.hiss({ from: 3200, to: 1800, seconds: 0.09, gain: 0.14, delay })),
  tin: (s) => {
    s.hiss({ from: 500, to: 900, seconds: 1.4, gain: 0.08 });
    [330, 392, 330].forEach((from, i) => s.tone({ wave: 'triangle', from, seconds: 0.9, gain: 0.11, delay: i * 0.42 }));
  },
  sniffs: (s) => {
    s.hiss({ from: 300, to: 1500, seconds: 1, gain: 0.26 });
    [392, 494, 587].forEach((from, i) => s.tone({ wave: 'triangle', from, seconds: 0.6, gain: 0.1, delay: 0.3 + i * 0.2 }));
  },
  thought: (s, e) => {
    const notes =
      [
        [523, 659],
        [466, 440],
        [523, 659, 1047],
      ][e.n] ?? [];
    notes.forEach((from, i) => s.tone({ wave: 'triangle', from, seconds: 0.3, gain: 0.16, delay: i * 0.11 }));
    if (e.n === 1)
      for (let i = 0; i < 7; i++) s.hiss({ from: 1800 + (i % 3) * 500, to: 1200, seconds: 0.06, gain: 0.09, q: 4, delay: 0.25 + i * 0.09 });
  },
  // three notes that everybody on the bridge can hear, a little out of tune
  goldhorn: (s) => {
    [
      [196, 0, 0.18],
      [262, 0.2, 0.18],
      [392, 0.4, 0.9],
    ].forEach(([from = 0, delay, seconds = 0]) => {
      for (const detune of [1, 1.006, 1.5])
        s.tone({ wave: 'sawtooth', from: from * detune, to: from * detune, seconds, gain: 0.13, delay });
    });
    s.tone({ wave: 'sawtooth', from: 48, to: 120, seconds: 1.3, gain: 0.2, delay: 0.7 });
  },
  vroom: (s, e) => {
    const low = e.n === 10 ? 52 : 78;
    s.tone({ wave: 'sawtooth', from: low, to: low * 2.6, seconds: 0.4, gain: 0.16 });
    s.tone({ wave: 'square', from: low * 1.5, to: low * 3.4, seconds: 0.3, gain: 0.06, delay: 0.05 });
  },
  sea: (s) => {
    s.hiss({ from: 900, to: 300, seconds: 0.4, gain: 0.18, type: 'lowpass' });
    s.tone({ wave: 'sine', from: 500, to: 900, seconds: 0.09, gain: 0.1, delay: 0.1 });
  },
  bluelight: (s) => {
    s.tone({ wave: 'sine', from: 70, to: 46, seconds: 3, gain: 0.4 });
    [220, 262, 311, 370].forEach((from, i) => s.tone({ wave: 'triangle', from, seconds: 2.4, gain: 0.1, delay: 0.25 + i * 0.4 }));
  },
  skid: (s) => {
    s.hiss({ from: 2600, to: 1100, seconds: 0.34, gain: 0.2, q: 5 });
    s.tone({ wave: 'sawtooth', from: 900, to: 620, seconds: 0.26, gain: 0.05 });
  },
  jump: (s) => s.tone({ from: 220, to: 420, seconds: 0.1, gain: 0.1 }),
  land: (s, e) => s.hiss({ from: 300, to: 90, seconds: 0.09, gain: Math.min(0.4, 0.06 * e.n), type: 'lowpass' }),
  boost: (s, _, kind) => {
    s.fart(kind);
    s.hiss({ from: 240, to: 1400, seconds: 0.2, gain: 0.16 });
    s.tone({ wave: 'sine', from: 150, to: 52, seconds: 0.16, gain: 0.5 });
  },
  free: (s, e) => {
    if (e.n === FREE.vault) {
      s.tone({ wave: 'sine', from: 170, to: 48, seconds: 0.2, gain: 0.6 });
      s.hiss({ from: 400, to: 1800, seconds: 0.18, gain: 0.22 });
    } else if (e.n === FREE.fly)
      for (let i = 0; i < 5; i++) s.hiss({ from: 2200 + i * 260, to: 1500, seconds: 0.05, gain: 0.12, q: 3, delay: i * 0.035 });
    else if (e.n === FREE.dash) {
      s.hiss({ from: 700, to: 3600, seconds: 0.2, gain: 0.2, q: 2 });
      s.tone({ wave: 'triangle', from: 520, to: 1040, seconds: 0.14, gain: 0.12 });
    } else {
      s.tone({ wave: 'triangle', from: 210, to: 90, seconds: 0.08, gain: 0.35 });
      s.tone({ from: 330, to: 620, seconds: 0.09, gain: 0.08 });
    }
  },
  grab: (s) => s.hiss({ from: 900, to: 300, seconds: 0.05, gain: 0.16 }),
  pull: (s) => s.tone({ from: 180, to: 300, seconds: 0.12, gain: 0.07 }),
  turn: (s, _, kind) => s.hiss({ from: kind === HERO.jarl ? 260 : 700, to: 200, seconds: 0.07, gain: 0.07, type: 'lowpass' }),
  stop: (s, _, kind) =>
    s.hiss({ from: kind === HERO.jarl ? 320 : 900, to: 180, seconds: kind === HERO.jarl ? 0.14 : 0.06, gain: 0.08, type: 'lowpass' }),
  toot: (s, _, kind) => s.fart(kind, 0.5, 0.25),
  swing: (s, e, kind) => {
    const jarl = kind === HERO.jarl;
    s.hiss({
      from: jarl ? 260 : 900,
      to: jarl ? 900 : 2600,
      seconds: jarl ? 0.16 : 0.07,
      gain: 0.16 + (e.n === 3 ? 0.08 : 0),
      delay: jarl ? 0.03 : 0,
    });
  },
  hit: (s, e) => {
    const p = Math.min(1, e.n / 30);
    s.tone({ wave: 'triangle', from: 260 - p * 110, to: 60 - p * 14, seconds: 0.09 + p * 0.16, gain: 0.35 + p * 0.45 });
    s.hiss({ from: 2600 - p * 1300, to: 420, seconds: 0.05 + p * 0.12, gain: 0.2 + p * 0.3 });
    if (p > 0.6) s.tone({ from: 95, to: 34, seconds: 0.26, gain: 0.3 });
  },
  gasbite: (s) => s.hiss({ from: 900, to: 500, seconds: 0.05, gain: 0.05 }),
  mixed: (s) => s.tone({ wave: 'triangle', from: 500, to: 900, seconds: 0.08, gain: 0.1 }),
  kill: (s, e) => {
    s.tone({ from: 480, to: 90, seconds: 0.2, gain: 0.16 });
    if (e.n === FOE.cheese) chord(s, [392, 330, 262, 196], 0.08);
  },
  poof: (s) => s.hiss({ from: 700, to: 2400, seconds: 0.16, gain: 0.14 }),
  shoot: (s, _, kind) => {
    if (kind === HERO.jarl) {
      s.tone({ wave: 'sine', from: 210, to: 30, seconds: 0.42, gain: 1 });
      s.hiss({ from: 3200, to: 160, seconds: 0.34, gain: 0.7, type: 'lowpass' });
      s.hiss({ from: 5000, to: 1200, seconds: 0.07, gain: 0.5 });
      for (let i = 0; i < 6; i++) s.tone({ from: 900 - i * 70, to: 380, seconds: 0.04, gain: 0.07, delay: 0.16 + i * 0.035 });
    } else if (kind === HERO.spider) {
      s.tone({ wave: 'triangle', from: 240, to: 80, seconds: 0.08, gain: 0.45 });
      s.hiss({ from: 1800, to: 700, seconds: 0.05, gain: 0.14 });
    } else if (kind === HERO.ink) {
      s.tone({ wave: 'sine', from: 760, to: 180, seconds: 0.16, gain: 0.3 });
      s.hiss({ from: 1200, to: 3000, seconds: 0.1, gain: 0.1 });
    } else s.hiss({ from: 3200, to: 1500, seconds: 0.05, gain: 0.16, q: 2 });
  },
  snap: (s, e) => {
    for (const i of [0, 1]) s.tone({ from: 520 + e.n * 160 + i * 240, to: 300, seconds: 0.04, gain: 0.22, delay: i * 0.05 });
    if (e.n === 2) s.hiss({ from: 1800, to: 500, seconds: 0.08, gain: 0.26, delay: 0.09 });
  },
  god: (s) => {
    s.tone({ wave: 'sawtooth', from: 55, to: 220, seconds: 0.7, gain: 0.3 });
    chord(s, [220, 330, 440, 660], 0.05, 0.16);
    s.hiss({ from: 5200, to: 300, seconds: 0.5, gain: 0.4 });
  },
  shrink: (s) => {
    s.tone({ wave: 'sine', from: 520, to: 1500, seconds: 0.35, gain: 0.2 });
    for (const i of [0, 1, 2]) s.ha(210 + i * 30, 0.5, 0.35 + i * 0.13);
  },
  zap: (s) => {
    s.hiss({ from: 6000, to: 1400, seconds: 0.09, gain: 0.3 });
    s.tone({ wave: 'sawtooth', from: 1300, to: 120, seconds: 0.1, gain: 0.12 });
  },
  divehit: (s) => {
    s.tone({ wave: 'sine', from: 260, to: 50, seconds: 0.2, gain: 0.7 });
    chord(s, [523, 784], 0.04, 0.12);
  },
  trap: (s, e) => s.tone({ wave: 'triangle', from: 380 + e.n * 90, seconds: 0.05, gain: 0.3 }),
  strike: (s, e) => {
    s.tone({ wave: 'triangle', from: 260 + e.n * 80, to: 70, seconds: 0.12, gain: 0.6 });
    chord(s, [523, 659, 784].slice(0, e.n), 0.04, 0.14);
  },
  bright: (s) => chord(s, [1047, 1568], 0.03, 0.12),
  heal: (s) => chord(s, [523, 659, 880], 0.05, 0.1),
  smell: (s) => s.fart(HERO.jarl, 1.6, 0.7),
  door: (s, e) => {
    s.tone({ wave: 'triangle', from: 190, to: 90, seconds: 0.09, gain: 0.35 });
    if (e.n) s.hiss({ from: 900, to: 400, seconds: 0.08, gain: 0.2 });
  },
  gate: (s) => {
    s.hiss({ from: 300, to: 1500, seconds: 0.3, gain: 0.3 });
    chord(s, [392, 523, 659], 0.06, 0.14);
  },
  spring: (s) => s.tone({ wave: 'sine', from: 180, to: 720, seconds: 0.22, gain: 0.35 }),
  cake: (s) => s.tone({ from: 1320, to: 1760, seconds: 0.07, gain: 0.09 }),
  bowl: (s, e) => {
    if (e.n > 0) {
      s.tone({ wave: 'sine', from: 120, to: 40, seconds: 0.3, gain: 0.8, delay: 0.36 });
      return chord(s, [523, 659, 784, 1047, 1319], 0.09, 0.2);
    }
    // clay, breaking where it hurts
    s.duck(0.2);
    s.hiss({ from: 6200, to: 900, seconds: 0.16, gain: 0.7, delay: 0.23 });
    for (let i = 0; i < 7; i++)
      s.tone({ wave: 'triangle', from: 2600 - i * 260, to: 1400 - i * 120, seconds: 0.09, gain: 0.2, delay: 0.23 + i * 0.045 });
    s.tone({ from: 290, to: 90, seconds: 0.6, gain: 0.2, delay: 0.3 });
  },
  windup: (s, e) => READY[e.n]?.(s),
  pellet: (s) => s.tone({ wave: 'square', from: 1300, to: 500, seconds: 0.06, gain: 0.12 }),
  lob: (s) => s.tone({ wave: 'sine', from: 320, to: 900, seconds: 0.22, gain: 0.14 }),
  splat: (s, e) => {
    if (e.n === MISSILE.bottle || e.n === MISSILE.plate) return s.hiss({ from: 7000, to: 2600, seconds: 0.16, gain: 0.34 });
    if (e.n === MISSILE.pellet || e.n === MISSILE.sneaker) return s.tone({ from: 420, to: 160, seconds: 0.05, gain: 0.1 });
    s.hiss({ from: 900, to: 200, seconds: 0.14, gain: 0.3, type: 'lowpass' });
    s.tone({ wave: 'sine', from: 260, to: 90, seconds: 0.12, gain: 0.2 });
  },
  batback: (s) => {
    s.tone({ wave: 'triangle', from: 520, to: 1500, seconds: 0.1, gain: 0.3 });
    s.hiss({ from: 2400, to: 900, seconds: 0.07, gain: 0.3 });
  },
  // a lid is a very small gong
  lidclang: (s) =>
    [1760, 2350, 3140].forEach((f, i) => s.tone({ wave: 'sine', from: f, to: f * 0.985, seconds: 0.32 - i * 0.08, gain: 0.13 })),
  lidsplit: (s) => {
    s.hiss({ from: 5000, to: 700, seconds: 0.25, gain: 0.4 });
    s.tone({ wave: 'sine', from: 1760, to: 420, seconds: 0.4, gain: 0.24 });
  },
  shove: (s) => s.hiss({ from: 400, to: 1300, seconds: 0.16, gain: 0.24 }),
  foam: (s) => s.hiss({ from: 700, to: 2600, seconds: 0.9, gain: 0.26 }),
  doorsnap: (s) => {
    s.tone({ wave: 'square', from: 240, to: 60, seconds: 0.12, gain: 0.34 });
    s.hiss({ from: 1800, seconds: 0.06, gain: 0.3 });
  },
  gulp: (s, e) => s.tone({ wave: 'sine', from: 150 + e.n * 45, to: 420 + e.n * 90, seconds: 0.16, gain: 0.3 }),
  choke: (s) =>
    [300, 210, 320, 180].forEach((f, i) => s.tone({ wave: 'sawtooth', from: f, to: f * 0.6, seconds: 0.12, gain: 0.2, delay: i * 0.13 })),
  bosscrash: (s) => {
    for (let i = 0; i < 9; i++)
      s.tone({ wave: 'triangle', from: 1900 - i * 150, to: 900 - i * 70, seconds: 0.1, gain: 0.12, delay: i * 0.07 });
    s.tone({ wave: 'sine', from: 120, to: 36, seconds: 0.8, gain: 0.5 });
  },
  flicker: (s) => [0, 0.09, 0.22].forEach((delay) => s.tone({ wave: 'square', from: 120, to: 118, seconds: 0.05, gain: 0.12, delay })),
  rumble: (s) => {
    s.tone({ wave: 'sawtooth', from: 46, to: 88, seconds: 1.3, gain: 0.36 });
    s.hiss({ from: 180, to: 700, seconds: 1.2, gain: 0.26 });
  },
  glass: (s) => {
    for (let i = 0; i < 7; i++)
      s.tone({ wave: 'sine', from: 3600 - i * 310, to: 2500 - i * 200, seconds: 0.09, gain: 0.08, delay: i * 0.03 });
    s.hiss({ from: 6000, seconds: 0.18, gain: 0.3 });
  },
  roar: (s) => {
    s.tone({ wave: 'sawtooth', from: 150, to: 52, seconds: 0.95, gain: 0.42 });
    s.tone({ wave: 'square', from: 76, to: 40, seconds: 0.9, gain: 0.22 });
  },
  scream: (s, e) => s.tone({ wave: 'square', from: 900 + e.n * 170, to: 1500 + e.n * 200, seconds: 0.5, gain: 0.09 }),
  flip: (s) => {
    s.tone({ wave: 'triangle', from: 210, to: 70, seconds: 0.18, gain: 0.45 });
    s.hiss({ from: 900, seconds: 0.12, gain: 0.3 });
  },
  suck: (s) => s.hiss({ from: 300, to: 3200, seconds: 1.4, gain: 0.3 }),
  lampfall: (s) => {
    s.hiss({ from: 3400, to: 900, seconds: 0.25, gain: 0.34 });
    s.tone({ wave: 'triangle', from: 320, to: 90, seconds: 0.14, gain: 0.34 });
  },
  bossin: (s) =>
    [92, 92, 69].forEach((f, i) => s.tone({ wave: 'sawtooth', from: f, to: f * 0.96, seconds: 0.24, gain: 0.34, delay: i * 0.27 })),
  crumble: (s) => [0, 0.06, 0.13].forEach((delay) => s.hiss({ from: 700, seconds: 0.04, gain: 0.2, delay })),
  crumbled: (s) => s.hiss({ from: 900, to: 200, seconds: 0.35, gain: 0.3 }),
  shutter: (s) => {
    s.tone({ wave: 'square', from: 300, to: 120, seconds: 0.07, gain: 0.3 });
    s.hiss({ from: 2200, seconds: 0.07, gain: 0.34 });
  },
  cratebreak: (s) => {
    s.hiss({ from: 1500, to: 400, seconds: 0.2, gain: 0.34 });
    s.tone({ wave: 'triangle', from: 240, to: 110, seconds: 0.12, gain: 0.3 });
  },
  bubble: (s) => s.tone({ wave: 'sine', from: 300, to: 900, seconds: 0.35, gain: 0.2 }),
  pop: (s) => s.tone({ wave: 'sine', from: 1300, to: 500, seconds: 0.06, gain: 0.3 }),
  boil: (s) =>
    [0, 0.14, 0.26, 0.36, 0.44].forEach((delay, i) =>
      s.tone({ wave: 'sine', from: 130 + i * 34, to: 210 + i * 40, seconds: 0.09, gain: 0.3, delay }),
    ),
  gurgle: (s, e) => {
    const near = 1 - Math.min(100, Math.max(0, e.n ?? 100)) / 100;
    s.tone({ wave: 'sine', from: 70 + near * 40, to: 130 + near * 90, seconds: 0.13, gain: 0.14 + near * 0.2 });
    s.tone({ wave: 'sine', from: 52, seconds: 0.09, gain: 0.12 + near * 0.2, delay: 0.07 });
  },
  lunge: (s) => {
    s.tone({ wave: 'sawtooth', from: 90, to: 330, seconds: 0.28, gain: 0.32 });
    s.hiss({ from: 400, to: 2200, seconds: 0.3, gain: 0.26 });
  },
  lasthit: (s) => {
    s.duck(0.5);
    s.tone({ wave: 'sine', from: 110, to: 30, seconds: 1.3, gain: 0.95 });
    s.hiss({ from: 5200, to: 140, seconds: 0.9, gain: 0.45 });
    chord(s, [196, 294, 392, 587], 0.02, 0.16);
  },
  storm: (s, e) =>
    chord(
      s,
      [523, 659, 784, 1047].map((f) => f * (1 + Math.min(1, e.n / 200))),
      0.04,
      0.13,
    ),
  freshair: (s) => {
    s.hiss({ from: 900, to: 7000, seconds: 0.7, gain: 0.4 });
    chord(s, [784, 1175, 1568], 0.03, 0.12);
  },
  laundry: (s) => {
    s.duck(0.6);
    s.tone({ wave: 'sine', from: 140, to: 24, seconds: 1.6, gain: 1 });
    s.hiss({ from: 6000, to: 100, seconds: 1.4, gain: 0.6 });
    for (let i = 0; i < 10; i++) s.fart(i % 4, 0.5, 0.3);
  },
  forks: (s) => {
    for (let n = 0; n < 4; n++)
      s.tone({ wave: 'triangle', from: 1900 + n * 340, to: 1300 + n * 200, seconds: 0.07, gain: 0.12, delay: n * 0.03 });
  },
  breath: (s) => s.hiss({ from: 300, to: 1500, seconds: 0.34, gain: 0.2, q: 1.4 }),
  shelf: (s, e) =>
    e.n ? s.hiss({ from: 3000, to: 500, seconds: 0.3, gain: 0.16 }) : s.hiss({ from: 900, to: 2600, seconds: 0.4, gain: 0.1 }),
  letgo: (s) => s.tone({ wave: 'sine', from: 1300, to: 700, seconds: 0.09, gain: 0.1 }),
  stomp: (s) => s.tone({ wave: 'square', from: 200, to: 620, seconds: 0.1, gain: 0.18 }),
  // it whistles higher and higher, like a kettle that has made up its mind
  hiss: (s) => {
    s.hiss({ from: 2600, to: 7200, seconds: 0.62, gain: 0.26, type: 'highpass' });
    s.tone({ wave: 'sine', from: 700, to: 2300, seconds: 0.62, gain: 0.12 });
  },
  // first the bang, then what beans do
  kaboom: (s) => {
    s.duck(0.25);
    s.tone({ wave: 'sine', from: 170, to: 28, seconds: 0.5, gain: 0.9 });
    s.hiss({ from: 2200, to: 90, seconds: 0.45, gain: 0.6, type: 'lowpass' });
    s.tone({ wave: 'sawtooth', from: 130, to: 62, seconds: 0.5, gain: 0.2, delay: 0.3 });
    s.tone({ wave: 'sawtooth', from: 96, to: 150, seconds: 0.16, gain: 0.16, delay: 0.84 });
  },
  // two notes that rub against each other, which is what makes a fly a fly
  buzz: (s, e) =>
    [0, 1].forEach((i) =>
      s.tone({
        wave: 'sawtooth',
        from: (e.n ? 260 : 196) + i * 9,
        to: (e.n ? 330 : 176) + i * 13,
        seconds: 0.42,
        gain: e.n ? 0.11 : 0.075,
      }),
    ),
  whiff: (s) => s.hiss({ from: 1800, to: 3600, seconds: 0.08, gain: 0.12 }),
  steal: (s) => chord(s, [1319, 988], 0.05, 0.1),
  rustle: (s) => {
    for (let i = 0; i < 3; i++) s.hiss({ from: 1500 + i * 500, to: 700, seconds: 0.05, gain: 0.16, delay: i * 0.07 });
  },
  fell: (s) => s.tone({ wave: 'sine', from: 900, to: 130, seconds: 0.5, gain: 0.3 }),
  lesson: (s) => chord(s, [659, 880, 1319], 0.06, 0.16),
  checkpoint: (s) => chord(s, [523, 698, 880], 0.07, 0.14),
  plate: (s) => s.hiss({ from: 2600, to: 3400, seconds: 0.1, gain: 0.14, q: 4 }),
  crash: (s) => {
    for (let i = 0; i < 4; i++) s.tone({ from: 2400 - i * 330, to: 1500, seconds: 0.05, gain: 0.09, delay: i * 0.022 });
    s.hiss({ from: 5200, seconds: 0.1, gain: 0.25 });
  },
  clang: (s) => {
    for (const f of [410, 632, 977]) s.tone({ wave: 'triangle', from: f, seconds: 0.32, gain: 0.2 });
  },
  splash: (s) => {
    s.hiss({ from: 700, to: 150, seconds: 0.4, gain: 0.5, type: 'lowpass' });
    s.fart(HERO.coach, 1.3, 0.4);
  },
  // on the road, 1 is a truck horn for JUMP, 2 a high one for DUCK, 3 the hog's own
  beep: (s, e) => {
    if (!e.n) return s.tone({ from: 700, seconds: 0.1, gain: 0.16 });
    const notes = [[], [196, 247], [392, 494], [110, 139, 165]][e.n] ?? [];
    for (const delay of e.n === 2 ? [0, 0.16] : [0])
      for (const from of notes) s.tone({ wave: 'sawtooth', from, to: from, seconds: e.n === 2 ? 0.11 : 0.34, gain: 0.11, delay });
  },
  pump: (s, e) => {
    if (e.n) return s.hiss({ from: 300, to: 1500, seconds: 0.5, gain: 0.34 });
    s.hiss({ from: 900, to: 200, seconds: 0.2, gain: 0.12 });
    s.tone({ wave: 'sine', from: 80, to: 46, seconds: 0.12, gain: 0.3 });
  },
  cheer: (s) => {
    s.hiss({ from: 900, to: 1500, seconds: 0.9, gain: 0.26, q: 1 });
    for (let i = 0; i < 5; i++) s.ha(170 + i * 24, 0.35, i * 0.1);
  },
  moonrise: (s) => {
    [65, 98, 131].forEach((from) => s.tone({ wave: 'sawtooth', from, to: from, seconds: 1.4, gain: 0.2 }));
    chord(s, [262, 311, 392], 0.2, 0.12);
  },
  gust: (s) => s.hiss({ from: 700, to: 200, seconds: 0.3, gain: 0.35 }),
  inhale: (s) => s.hiss({ from: 200, to: 2600, seconds: 1.7, gain: 0.5 }),
  burst: (s) => {
    s.fart(0, 2.8, 1);
    s.tone({ wave: 'sine', from: 160, to: 24, seconds: 1.2, gain: 0.8 });
    chord(s, [523, 659, 784, 1047, 1319], 0.12, 0.18);
  },
  lights: (s) => chord(s, [523, 659, 784], 0.07, 0.14),
  dark: (s) => s.tone({ wave: 'sawtooth', from: 220, to: 30, seconds: 0.9, gain: 0.3 }),
  // every one in a chain is a step higher
  lanternpop: (s, e) => {
    const up = 2 ** (Math.min(14, e.n) / 12);
    chord(s, [523 * up, 784 * up], 0.03, 0.18);
    s.hiss({ from: 3000, to: 600, seconds: 0.12, gain: 0.25 });
  },
  // small ones are high, big ones are low
  stinkpop: (s, e) => {
    s.tone({ wave: 'triangle', from: 1500 - e.n * 330, to: 500 - e.n * 110, seconds: 0.12, gain: 0.26 });
    s.hiss({ from: 2400, to: 500, seconds: 0.14, gain: 0.2 });
  },
  airblast: (s, e) => {
    s.fart(Math.max(0, e.who) % 4, 2.2, 1);
    s.tone({ wave: 'sine', from: 150, to: 36, seconds: 0.5, gain: 0.5 });
  },
  turbo: (s) => chord(s, [523, 659, 784, 1047, 1319], 0.04, 0.16),
  tumble: (s) => s.tone({ wave: 'sawtooth', from: 300, to: 70, seconds: 0.45, gain: 0.22 }),
  goldsock: (s) => chord(s, [1319, 1568, 2093], 0.05, 0.1),
  golden: (s) => chord(s, [784, 988, 1175, 1568, 2093], 0.05, 0.18),
  broke: (s) => s.tone({ wave: 'square', from: 420, to: 90, seconds: 0.3, gain: 0.2 }),
  stormout: (s) => chord(s, [392, 330, 262, 196], 0.14, 0.2),
  gong: (s, e) =>
    [0, 0.2, 0.4]
      .slice(0, e.n ? 1 : 3)
      .forEach((delay) => [1180, 1770, 2360].forEach((from) => s.tone({ wave: 'triangle', from, seconds: 0.4, gain: 0.14, delay }))),
  ropes: (s) =>
    [0, 0.08, 0.16].forEach((delay, i) => s.tone({ wave: 'triangle', from: 300 - i * 60, to: 90, seconds: 0.3, gain: 0.3, delay })),
  twang: (s) => s.tone({ wave: 'triangle', from: 120, to: 210, seconds: 0.18, gain: 0.3 }),
  clap: (s) => {
    s.hiss({ from: 3000, to: 500, seconds: 0.12, gain: 0.6 });
    s.tone({ wave: 'sine', from: 130, to: 40, seconds: 0.3, gain: 0.6 });
  },
  hug: (s, e) => s.tone({ wave: 'triangle', from: e.n ? 300 : 500, to: e.n ? 120 : 620, seconds: 0.3, gain: 0.24 }),
  wink: (s) => {
    s.duck(0.6);
    s.tone({ wave: 'sine', from: 1760, to: 2093, seconds: 0.14, gain: 0.16, delay: 0.3 });
  },
  bigfart: (s, e) => {
    s.fart(0, 2.6, 1);
    if (e.n) s.fart(3, 1.6, 1);
    s.hiss({ from: 180, to: 1200, seconds: 0.8, gain: 0.35 });
  },
  soak: (s) => s.hiss({ from: 2400, to: 900, seconds: 0.3, gain: 0.3 }),
  shower: (s) => s.hiss({ from: 5200, to: 4200, seconds: 1.8, gain: 0.16 }),
  friend: (s) => chord(s, [523, 659, 784, 1047], 0.09, 0.16),
  open: (s) => chord(s, [784, 988, 1175], 0.05, 0.16),
  crack: (s) => {
    s.hiss({ from: 2600, to: 300, seconds: 0.16, gain: 0.5 });
    s.tone({ wave: 'sine', from: 160, to: 40, seconds: 0.3, gain: 0.6 });
  },
  snapback: (s) => s.tone({ wave: 'sine', from: 900, to: 120, seconds: 0.18, gain: 0.4 }),
  scene: (s) => chord(s, [262, 392], 0.1, 0.12),
  sceneend: (s) => chord(s, [392, 494, 587, 784], 0.09, 0.14),
  first: (s) => chord(s, [880, 1175], 0.05, 0.08),
  bounce: (s, e) => s.tone({ wave: 'triangle', from: 300 + (3 - e.n) * 70, to: 150, seconds: 0.07, gain: 0.3 }),
  car: (s) => {
    s.tone({ wave: 'sine', from: 1900, to: 2500, seconds: 0.2, gain: 0.1 });
    for (const i of [0, 1]) s.tone({ from: 392, seconds: 0.1, gain: 0.14, delay: 0.4 + i * 0.16 });
    s.tone({ wave: 'sawtooth', from: 60, to: 190, seconds: 0.9, gain: 0.16, delay: 0.35 });
  },
  carhit: (s) => {
    s.tone({ wave: 'sine', from: 130, to: 38, seconds: 0.2, gain: 0.55 });
    s.hiss({ from: 1600, to: 300, seconds: 0.12, gain: 0.28 });
  },
  ride: (s) => chord(s, [523, 659, 880], 0.05, 0.12),
  chai: (s) => chord(s, [440, 587], 0.07, 0.1),
  ...CANNONS,
  beat: (s, e) => s.tone({ wave: 'triangle', from: 330 * 2 ** (([0, 0, 3, 7, 10, 12][e.n] ?? 12) / 12), seconds: 0.09, gain: 0.16 }),
  ink: (s) => {
    chord(s, [294, 370, 440, 587], 0.08, 0.12);
    s.hiss({ from: 600, to: 2800, seconds: 0.5, gain: 0.12, q: 2 });
  },
  inkhit: (s) => s.hiss({ from: 2600, to: 700, seconds: 0.08, gain: 0.18, q: 2 }),
  roll: (s, e) => {
    if (e.n === 20) {
      chord(s, [523, 659, 784, 1047, 1319, 1568], 0.06, 0.2);
      s.tone({ wave: 'sine', from: 140, to: 34, seconds: 0.4, gain: 0.7 });
    } else if (e.n === 1) s.tone({ from: 200, to: 110, seconds: 0.2, gain: 0.12 });
    else s.tone({ wave: 'triangle', from: 700 + e.n * 25, seconds: 0.04, gain: 0.1 });
  },
  cardhit: (s) => s.hiss({ from: 4200, to: 1200, seconds: 0.06, gain: 0.22, q: 2 }),
  wallhit: (s) => s.tone({ from: 420, to: 260, seconds: 0.05, gain: 0.12 }),
  fullrun: (s) => s.tone({ wave: 'sine', from: 90, to: 150, seconds: 0.16, gain: 0.3 }),
  laugh: (s, e) => {
    if (e.n) for (const i of [0, 1]) s.ha(150 - e.n * 0.25, 0.55, i * 0.12);
    else s.hiss({ from: 500, to: 1600, seconds: 0.2, gain: 0.1 });
  },
  camp: (s) => chord(s, [262, 330, 392], 0.07, 0.1),
  ready: (s) => chord(s, [523, 784, 1047, 1568], 0.05, 0.16),
  link: (s, e) => chord(s, [392, 523, 659, 784, 1047].slice(0, e.n + 1), 0.05, 0.2),
  sign: (s, e) => SIGNS[e.n]?.(s),
  // everything stops. Then one small tap, and nothing
  hush: (s) => {
    s.duck(0.5);
    s.tone({ wave: 'sine', from: 1320, seconds: 0.05, gain: 0.1 });
  },
  finish: (s, e, kind) => FINISHES[e.n]?.(s, kind),
  bigone: (s, _, kind) => {
    s.fart(kind, 1.9, 1);
    s.fart(0, 2.4, 0.9);
    s.tone({ wave: 'sine', from: 110, to: 26, seconds: 0.9, gain: 0.8 });
    s.hiss({ from: 200, to: 3000, seconds: 0.7, gain: 0.3 });
  },
  hurt: (s, _, kind) => {
    s.tone({ from: kind === HERO.jarl ? 190 : 270, to: 90, seconds: 0.16, gain: 0.22 });
    s.hiss({ from: 1200, to: 300, seconds: 0.1, gain: 0.26 });
  },
  shield: (s) => chord(s, [880, 1175], 0.04, 0.12),
  down: (s) => s.tone({ from: 330, to: 62, seconds: 0.7, gain: 0.2 }),
  revived: (s) => chord(s, [330, 440, 554, 659], 0.06),
  getup: (s) => chord(s, [262, 330, 392], 0.06),
  food: (s, e) => chord(s, e.n > 1 ? [523, 659, 784, 988] : [523, 659], 0.05, 0.12),
  topping: (s) => chord(s, [392, 523, 659, 784, 1047], 0.05, 0.14),
  cough: (s) => {
    for (const i of [0, 1]) s.hiss({ from: 900, to: 420, seconds: 0.07, gain: 0.26, q: 2, delay: i * 0.13 });
  },
  warn: (s, e) => chord(s, e.n ? [330, 330] : [660, 660], 0.07, 0.1),
  hop: (s, e) => s.tone({ from: 160, to: 420 / e.n, seconds: 0.12, gain: 0.08 * e.n }),
  cling: (s) => s.tone({ from: 700, to: 300, seconds: 0.09, gain: 0.12 }),
  spray: (s) => s.hiss({ from: 5200, to: 3200, seconds: 0.45, gain: 0.24, type: 'highpass' }),
  /** A boss has had enough, and says so before everybody flies. */
  brace: (s) => s.tone({ wave: 'triangle', from: 90, to: 260, seconds: 0.38, gain: 0.26 }),
  getsout: (s) => {
    s.tone({ wave: 'sine', from: 210, to: 48, seconds: 0.28, gain: 0.5 });
    s.hiss({ from: 300, to: 1900, seconds: 0.22, gain: 0.26 });
  },
  slam: (s, e) => {
    s.tone({ wave: 'sine', from: 120, to: 30, seconds: 0.2 + e.n * 0.1, gain: 0.5 + e.n * 0.1 });
    s.hiss({ from: 700, to: 90, seconds: 0.2 + e.n * 0.05, gain: 0.3, type: 'lowpass' });
  },
  skyhang: (s) => s.tone({ wave: 'triangle', from: 240, to: 760, seconds: 0.2, gain: 0.16 }),
  skyfall: (s) => s.tone({ wave: 'sine', from: 900, to: 160, seconds: 0.22, gain: 0.18 }),
  skyhammer: (s, e) => {
    s.tone({ wave: 'sine', from: 150, to: 26, seconds: 0.3 + e.n * 0.08, gain: 0.8 });
    s.tone({ wave: 'triangle', from: 1900, to: 700, seconds: 0.12, gain: 0.22 });
    s.hiss({ from: 900, to: 80, seconds: 0.35 + e.n * 0.05, gain: 0.45, type: 'lowpass' });
  },
  split: (s) => s.hiss({ from: 300, to: 2200, seconds: 0.3, gain: 0.4 }),
  print: (s) => chord(s, [220, 247, 277, 294, 330], 0.09, 0.06),
  wallbreak: (s) => {
    for (let i = 0; i < 4; i++) s.tone({ from: 640 - i * 80, to: 300, seconds: 0.05, gain: 0.1, delay: i * 0.03 });
  },
  crouch: (s) => s.hiss({ from: 500, to: 220, seconds: 0.06, gain: 0.07, type: 'lowpass' }),
  emote: (s, e) => {
    if (e.n === HERO.jarl) {
      for (let i = 0; i < 4; i++) s.tone({ from: 700 + i * 110, to: 420, seconds: 0.04, gain: 0.12, delay: 0.42 + i * 0.4 });
      for (const i of [0, 1, 2]) s.ha(150, 0.3, 2.9 + i * 0.16);
    } else s.hiss({ from: 1800, to: 3200, seconds: 1.0, gain: 0.07, q: 3, delay: 0.8 });
  },
  feast: (s, e) => {
    chord(s, [392, 494, 587, 784], 0.07, 0.12);
    // slurp
    for (let i = 0; i < e.n * 2; i++) s.hiss({ from: 700, to: 2600, seconds: 0.22, gain: 0.12, q: 3, delay: 0.8 + i * 0.55 });
  },
  whistle: (s) => {
    s.tone({ wave: 'sine', from: 2100, to: 2300, seconds: 0.09, gain: 0.08 });
    s.tone({ wave: 'sine', from: 2300, to: 2050, seconds: 0.14, gain: 0.08, delay: 0.1 });
  },
  // what a hit on something big did: a bite into a hard cheese, a knuckle on a door, and an empty pot
  works: (s) => {
    s.tone({ wave: 'sine', from: 190, to: 42, seconds: 0.2, gain: 0.55 });
    s.hiss({ from: 2600, to: 500, seconds: 0.11, gain: 0.34 });
    s.hiss({ from: 4200, to: 1800, seconds: 0.05, gain: 0.2, delay: 0.06, q: 3 });
  },
  barely: (s) => s.tone({ wave: 'triangle', from: 150, to: 96, seconds: 0.07, gain: 0.26 }),
  nope: (s) => [523, 831, 1244].forEach((f, i) => s.tone({ wave: 'sine', from: f, to: f * 0.97, seconds: 0.26 - i * 0.06, gain: 0.14 })),
  blocked: (s) => s.hiss({ from: 1500, seconds: 0.04, gain: 0.12 }),
  wave: (s) => chord(s, [330, 440], 0.12, 0.12),
  cleared: (s) => chord(s, [392, 494, 587, 784, 988], 0.1),
  pick: (s) => chord(s, [440, 554, 659], 0.08, 0.1),
  over: (s) => chord(s, [330, 294, 262, 196], 0.18),
};

/** Plays one step's events. The same sound twice in a step is played once, so crowds do not clip. */
export function playEvents(s: Synth, w: World): void {
  const done = new Set<EventType>();
  for (const e of w.events) {
    if (done.has(e.type) && e.type !== 'boost') continue;
    done.add(e.type);
    PLAYERS[e.type]?.(s, e, w.heroes[e.who]?.kind ?? HERO.coach);
  }
}
