import { FOE, FREE, HERO, type EventType, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Synth } from './synth';

type Player = (s: Synth, e: SimEvent, kind: number) => void;

const chord = (s: Synth, notes: readonly number[], gap: number, gain = 0.14) =>
  notes.forEach((from, i) => s.tone({ from, seconds: 0.16, gain, delay: i * gap }));

/** What each event sounds like. Bigger hits are lower, longer and louder. */
const PLAYERS: Partial<Record<EventType, Player>> = {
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
    } else if (e.n === FREE.card) chord(s, [784, 1175], 0.05, 0.1);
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
      for (let i = 0; i < 3; i++) s.tone({ from: 520 - i * 90, to: 240, seconds: 0.05, gain: 0.12, delay: i * 0.018 });
      s.tone({ wave: 'triangle', from: 170, to: 60, seconds: 0.1, gain: 0.4 });
    } else if (kind === HERO.spider) {
      s.tone({ wave: 'triangle', from: 240, to: 80, seconds: 0.08, gain: 0.45 });
      s.hiss({ from: 1800, to: 700, seconds: 0.05, gain: 0.14 });
    } else if (kind === HERO.ink) {
      s.tone({ wave: 'sine', from: 760, to: 180, seconds: 0.16, gain: 0.3 });
      s.hiss({ from: 1200, to: 3000, seconds: 0.1, gain: 0.1 });
    } else s.hiss({ from: 3200, to: 1500, seconds: 0.05, gain: 0.16, q: 2 });
  },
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
  charged: (s) => chord(s, [659, 988, 1319], 0.04, 0.14),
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
  charge: (s) => s.tone({ wave: 'sawtooth', from: 60, to: 240, seconds: 0.6, gain: 0.16 }),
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
  slam: (s, e) => {
    s.tone({ wave: 'sine', from: 120, to: 30, seconds: 0.2 + e.n * 0.1, gain: 0.5 + e.n * 0.1 });
    s.hiss({ from: 700, to: 90, seconds: 0.2 + e.n * 0.05, gain: 0.3, type: 'lowpass' });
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
