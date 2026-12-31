import type { Synth } from './synth';

const notes = (s: Synth, list: readonly number[], gap: number, seconds: number, gain: number) =>
  list.forEach((from, i) => s.tone({ wave: 'triangle', from, seconds, gain, delay: i * gap }));

/** The opening: a cold street, a warm pot, a ladle, two words, and four pairs of chopsticks. */
export function storyCue(s: Synth, shot: number, beat: number): void {
  if (shot === 0) {
    s.hiss({ from: 300, to: 700, seconds: 3, gain: 0.05 });
    notes(s, [392, 494, 587, 494], 0.55, 1.2, 0.1);
  } else if (shot === 1) {
    for (let i = 0; i < 9; i++) s.tone({ wave: 'sine', from: 140 + (i % 3) * 40, to: 320, seconds: 0.09, gain: 0.13, delay: i * 0.28 });
    notes(s, [330, 392, 494], 0.6, 1.2, 0.1);
  } else if (shot === 2) {
    // the same few notes every season, a small fart, a bigger one, and somebody breathes on the window
    if (beat === 1 || beat === 3 || beat === 4) s.fart(3, 0.35 + beat * 0.08, 0.35);
    if (beat < 5) notes(s, [392, 494, 587].slice(beat % 2), 0.16, 0.5, 0.09);
    if (beat === 5) s.hiss({ from: 260, to: 520, seconds: 0.9, gain: 0.14 });
    if (beat === 6) notes(s, [587, 880], 0.14, 0.3, 0.13);
    if (beat === 7) notes(s, [440, 392, 330], 0.3, 0.9, 0.11);
  } else if (shot === 3) s.hiss({ from: 1400 + beat * 500, to: 700, seconds: 0.16, gain: 0.12, q: 3 });
  else if (shot === 4 && beat === 2) notes(s, [523, 659, 784], 0.12, 0.7, 0.13);
  else if (shot === 5 && beat)
    [0, 0.05].forEach((delay) => s.tone({ wave: 'triangle', from: 900 + beat * 160, to: 700, seconds: 0.05, gain: 0.25, delay }));
}

/** A chair over a wooden floor, a full house, one bite, and what comes of it. */
function fifthCue(s: Synth, beat: number): void {
  if (beat === 1) s.hiss({ from: 520, to: 340, seconds: 0.4, gain: 0.24, q: 5 });
  else if (beat === 2) notes(s, [330, 392], 0.16, 0.6, 0.12);
  else if (beat === 5) s.hiss({ from: 700, to: 2600, seconds: 0.35, gain: 0.16, q: 4 });
  else if (beat === 6) notes(s, [523, 659, 784, 1047], 0.09, 0.6, 0.13);
  else if (beat === 7) s.fart(1, 0.9, 0.8);
  // and then nothing at all, which is the joke
  else if (beat === 9) s.tone({ wave: 'sine', from: 98, seconds: 0.5, gain: 0.2, delay: 0.3 });
}

/** A click, a flash, a little motor, and a pen. */
function photoCue(s: Synth, beat: number): void {
  if (beat === 1) {
    s.tone({ wave: 'square', from: 1700, to: 500, seconds: 0.04, gain: 0.2 });
    s.hiss({ from: 5000, to: 1200, seconds: 0.3, gain: 0.2 });
  } else if (beat === 2) s.tone({ wave: 'sawtooth', from: 130, to: 150, seconds: 0.5, gain: 0.08 });
  else if (beat === 6) [0, 0.09, 0.2, 0.28, 0.4].forEach((delay) => s.hiss({ from: 2600, to: 3400, seconds: 0.06, gain: 0.08, delay }));
}

/** The same for the pictures after the last fight. */
export function payoffCue(s: Synth, shot: number, beat: number): void {
  if (shot === 0 && beat === 2) s.tone({ wave: 'sine', from: 900, to: 380, seconds: 0.16, gain: 0.25 });
  else if (shot === 0 && beat === 3) s.hiss({ from: 2400, to: 900, seconds: 0.5, gain: 0.14 });
  else if (shot === 0 && beat === 4) s.hiss({ from: 400, to: 900, seconds: 1.1, gain: 0.3 });
  else if (shot === 1) notes(s, [392, 494, 587, 784], 0.4, 1.4, 0.12);
  else if (shot === 2 && beat)
    [0, 0.05].forEach((delay) => s.tone({ wave: 'triangle', from: 900 + beat * 160, to: 700, seconds: 0.05, gain: 0.25, delay }));
  else if (shot === 3 && beat === 0) notes(s, [330, 294, 262], 0.34, 0.9, 0.11);
  else if (shot === 3 && beat === 2) s.hiss({ from: 900, to: 500, seconds: 0.25, gain: 0.16 });
  else if (shot === 3 && beat === 4) notes(s, [392, 494, 587], 1.47, 1.6, 0.13);
  else if (shot === 4) fifthCue(s, beat);
  else if (shot === 5) photoCue(s, beat);
  else if (shot === 6 && beat === 2) s.tone({ wave: 'square', from: 220, to: 120, seconds: 0.06, gain: 0.2 });
  else if (shot === 6 && beat === 3) notes(s, [523, 659, 784, 1047], 0.12, 1, 0.13);
  else if (shot === 8 && beat === 1) s.tone({ wave: 'square', from: 1200, to: 900, seconds: 0.03, gain: 0.12 });
  else if (shot === 8 && beat === 2) notes(s, [196, 233, 294, 349], 0.7, 2, 0.12);
  else if (shot === 8 && beat === 3) {
    // a very long sniff
    s.hiss({ from: 180, to: 900, seconds: 1.3, gain: 0.26 });
    s.tone({ wave: 'sine', from: 46, to: 62, seconds: 1.6, gain: 0.3 });
  } else if (shot === 9) notes(s, [392, 494, 587, 784, 587, 494, 392], 0.62, 1.6, 0.12);
}

/** The old pot after a scene: a crackle, and a chord that gets thinner. */
export function potCue(s: Synth, scene: number): void {
  s.hiss({ from: 500, to: 260, seconds: 1.6, gain: 0.16 - scene * 0.014 });
  for (let i = 0; i < 8 - scene; i++)
    s.tone({ wave: 'square', from: 1500 + ((i * 370) % 900), seconds: 0.015, gain: 0.07, delay: 0.1 + i * 0.19 });
  notes(s, [294, 262, 220].slice(0, scene > 5 ? 1 : 3), 0.36, 1.1, 0.1);
}
