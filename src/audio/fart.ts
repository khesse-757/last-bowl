import type { Rng } from '../sim/rng';

export interface FartVoice {
  /** Flaps per second at the start, in the middle and at the end. */
  pitch: readonly [number, number, number];
  seconds: number;
  /** 0 is clean, 1 is a disaster. */
  wet: number;
}

/** JARL is a tuba. COACH is polite about it. */
export const VOICES: readonly FartVoice[] = [
  { pitch: [118, 62, 84], seconds: 0.52, wet: 0.5 },
  { pitch: [170, 110, 210], seconds: 0.34, wet: 0.3 },
  { pitch: [150, 96, 130], seconds: 0.42, wet: 0.6 },
  { pitch: [190, 142, 236], seconds: 0.27, wet: 0.2 },
];

/** One fart, sample by sample: a train of uneven little flaps through a soft tube. */
export function makeFart(v: FartVoice, rate: number, rng: Rng): Float32Array<ArrayBuffer> {
  const length = Math.floor(v.seconds * (0.85 + rng.next() * 0.3) * rate);
  const out = new Float32Array(length);
  const shift = 0.9 + rng.next() * 0.22;
  let phase = 0;
  let flap = 1;
  let gap = 1;
  let [low, tube, tubeSpeed] = [0, 0, 0];
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const [a, b, c] = v.pitch;
    const pitch = t < 0.45 ? a + (b - a) * Math.sin((t / 0.45) * 1.57) : b + (c - b) * ((t - 0.45) / 0.55) ** 2;
    phase += (pitch * shift * gap) / rate;
    if (phase >= 1) {
      phase -= 1;
      flap = 0.6 + rng.next() * 0.4;
      // a lazy flap now and then is what makes it funny
      gap = 1 + (rng.next() - 0.5) * 0.35 * (0.4 + v.wet);
    }
    const burst = Math.exp(-phase * 5) * Math.sin(phase * 14);
    const air = (rng.next() * 2 - 1) * Math.exp(-phase * 3) * (0.12 + v.wet * 0.28);
    const loud = Math.min(1, t * 40) * Math.min(1, (1 - t) * 7);
    const raw = (burst + air) * flap * loud;
    // a round resonance around 330 Hz, then a gentle top cut
    tubeSpeed += (raw - tube) * 0.012 * (22050 / rate) - tubeSpeed * 0.05;
    tube += tubeSpeed;
    low += (raw * 0.9 + tube * 0.5 - low) * 0.42;
    out[i] = low;
  }
  const peak = out.reduce((m, s) => Math.max(m, Math.abs(s)), 0.001);
  for (let i = 0; i < length; i++) out[i] = ((out[i] as number) / peak) * 0.9;
  return out;
}
