import type { EventType, SimEvent } from '../sim/state';
import type { Synth } from './synth';

/** INK's charge and SPIDER's Punt. One is light under pressure, the other is a boot, a ball and a full stadium. */
export const CANNONS: Partial<Record<EventType, (s: Synth, e: SimEvent) => void>> = {
  // a hum that climbs while he holds it, two notes rubbing against each other. Full, it only purrs
  hum: (s, e) => {
    const u = e.n / 100;
    const from = 82 * 2 ** (u * 1.6);
    const last = u >= 1 ? 0.12 : 0.17;
    s.tone({ wave: 'sawtooth', from, to: from * 1.05, seconds: last, gain: 0.05 + u * 0.08 });
    s.tone({ wave: 'sine', from: from * 2.02, to: from * 2.12, seconds: last, gain: 0.08 + u * 0.12 });
    if (u > 0.4) s.hiss({ from: 900 + u * 2600, seconds: 0.09, gain: 0.03 + u * 0.05, q: 6 });
  },
  // the click: something locks
  charged: (s) => {
    s.tone({ wave: 'square', from: 2400, to: 1500, seconds: 0.025, gain: 0.2 });
    s.hiss({ from: 6200, seconds: 0.03, gain: 0.3 });
    s.tone({ wave: 'square', from: 3300, to: 2900, seconds: 0.03, gain: 0.16, delay: 0.05 });
    s.tone({ wave: 'sine', from: 988, to: 1319, seconds: 0.3, gain: 0.12, delay: 0.06 });
  },
  boom: (s, e) => {
    if (e.n < 2) {
      s.tone({ wave: 'sine', from: 260, to: 62, seconds: 0.26, gain: 0.55 });
      s.hiss({ from: 2600, to: 500, seconds: 0.16, gain: 0.26 });
      return;
    }
    // the crack on top
    s.hiss({ from: 7200, to: 1500, seconds: 0.06, gain: 0.8 });
    s.tone({ wave: 'square', from: 1500, to: 160, seconds: 0.07, gain: 0.26 });
    // the deep part: one you hear and one you feel
    s.tone({ wave: 'sine', from: 190, to: 30, seconds: 0.6, gain: 1 });
    s.tone({ wave: 'triangle', from: 98, to: 41, seconds: 0.85, gain: 0.55, delay: 0.02 });
    // and the long tail, rolling away between the houses
    s.hiss({ from: 1500, to: 90, seconds: 1.3, gain: 0.42, type: 'lowpass', delay: 0.05 });
    [0.28, 0.52, 0.8].forEach((delay, i) =>
      s.hiss({ from: 520 - i * 120, to: 80, seconds: 0.4, gain: 0.2 / (i + 1), type: 'lowpass', delay }),
    );
    s.tone({ wave: 'sine', from: 740, to: 185, seconds: 0.7, gain: 0.09, delay: 0.06 });
  },
  boomhit: (s, e) => {
    const full = e.n > 1;
    s.tone({ wave: 'sine', from: full ? 150 : 220, to: 34, seconds: full ? 0.36 : 0.16, gain: full ? 0.9 : 0.4 });
    s.hiss({ from: 1900, to: 160, seconds: full ? 0.26 : 0.1, gain: full ? 0.55 : 0.24, type: 'lowpass' });
    if (full)
      for (let i = 0; i < 5; i++)
        s.tone({ wave: 'triangle', from: 1700 - i * 240, to: 600, seconds: 0.05, gain: 0.09, delay: 0.05 + i * 0.03 });
  },
  // leather on denim, a bit higher every time
  knee: (s, e) => {
    s.tone({ wave: 'triangle', from: 190 + e.n * 1.7, to: 110 + e.n, seconds: 0.07, gain: 0.34 });
    s.hiss({ from: 1100, to: 500, seconds: 0.03, gain: 0.12 });
  },
  // the crowd sees it coming
  glows: (s) => {
    s.tone({ wave: 'sine', from: 1175, to: 1568, seconds: 0.22, gain: 0.14 });
    s.hiss({ from: 420, to: 1100, seconds: 0.8, gain: 0.16, q: 1.2 });
  },
  punt: (s, e) => {
    // thump
    s.tone({ wave: 'sine', from: 250, to: 40, seconds: 0.24, gain: 1 });
    s.tone({ wave: 'triangle', from: 420, to: 90, seconds: 0.1, gain: 0.5 });
    s.hiss({ from: 2400, to: 300, seconds: 0.09, gain: 0.5, type: 'lowpass' });
    // whistle: down for the cannon, up and up for the high one
    const [from, to] = e.n ? [900, 2700] : [2500, 850];
    s.tone({ wave: 'sine', from, to, seconds: e.n ? 0.62 : 0.5, gain: 0.13, delay: 0.05 });
    s.tone({ wave: 'sine', from: from * 1.012, to: to * 1.02, seconds: 0.46, gain: 0.07, delay: 0.05 });
    crowd(s, 0.2, 0.7);
  },
  // it is coming back down
  meteor: (s) => s.tone({ wave: 'sine', from: 2900, to: 420, seconds: 0.42, gain: 0.15 }),
  punthit: (s, e) => {
    s.tone({ wave: 'triangle', from: 230, to: 46, seconds: e.n ? 0.34 : 0.16, gain: e.n ? 0.8 : 0.5 });
    s.hiss({ from: 3000, to: 400, seconds: 0.09, gain: 0.34 });
    if (e.n) crowd(s, 0.34, 1);
  },
  crater: (s) => {
    s.tone({ wave: 'sine', from: 170, to: 28, seconds: 0.5, gain: 0.95 });
    s.hiss({ from: 2000, to: 90, seconds: 0.5, gain: 0.55, type: 'lowpass' });
    crowd(s, 0.32, 1.1);
  },
};

/** A few thousand people who all stood up at once. */
function crowd(s: Synth, gain: number, seconds: number): void {
  s.hiss({ from: 620, to: 1250, seconds, gain, q: 0.9, delay: 0.08 });
  s.hiss({ from: 1500, to: 2100, seconds: seconds * 0.8, gain: gain * 0.45, q: 1.4, delay: 0.14 });
  for (let i = 0; i < 3; i++) s.ha(210 + i * 46, gain * 0.5, 0.12 + i * 0.09);
}
