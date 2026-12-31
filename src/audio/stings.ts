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

/** The same for the pictures after the last fight. */
export function payoffCue(s: Synth, shot: number, beat: number): void {
  if (shot === 0 && beat === 2) s.tone({ wave: 'sine', from: 900, to: 380, seconds: 0.16, gain: 0.25 });
  else if (shot === 0 && beat === 3) s.hiss({ from: 2400, to: 900, seconds: 0.5, gain: 0.14 });
  else if (shot === 0 && beat === 4) s.hiss({ from: 400, to: 900, seconds: 1.1, gain: 0.3 });
  else if (shot === 1) notes(s, [392, 494, 587, 784], 0.4, 1.4, 0.12);
  else if (shot === 2 && beat)
    [0, 0.05].forEach((delay) => s.tone({ wave: 'triangle', from: 900 + beat * 160, to: 700, seconds: 0.05, gain: 0.25, delay }));
  else if (shot === 3) notes(s, [196, 233, 294, 349], 0.7, 2, 0.12);
}
