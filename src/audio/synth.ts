import { Rng } from '../sim/rng';
import { makeFart, VOICES } from './fart';

type Wave = OscillatorType;
type Bus = 'effects' | 'farts';

export interface Tone {
  wave?: Wave;
  from: number;
  to?: number;
  seconds: number;
  gain?: number;
  delay?: number;
}

export interface Hiss {
  /** Filter pitch at the start and end. */
  from: number;
  to?: number;
  seconds: number;
  gain?: number;
  type?: BiquadFilterType;
  q?: number;
  delay?: number;
}

const VARIANTS = 5;

/** Every sound is made here from tones and noise. Nothing is downloaded. */
export class Synth {
  private context: AudioContext | null = null;
  private buses!: Record<Bus, GainNode>;
  private noise!: AudioBuffer;
  private farts: AudioBuffer[][] = [];
  readonly rng = new Rng(17);
  private levels: Record<Bus, number> = { effects: 0.8, farts: 1 };

  /** Phones only allow sound from inside a tap, so this runs on the first one, and again whenever sound was cut off. */
  unlock(): void {
    if (!this.context) {
      // lets the game be heard even when an iPhone's ring switch is off
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback';
      const context = new AudioContext({ latencyHint: 'interactive' });
      this.build(context);
      this.context = context;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  /** The clock music is written against, or null while there is no sound. */
  get time(): number | null {
    return this.context?.state === 'running' ? this.context.currentTime : null;
  }

  get running(): boolean {
    return this.context?.state === 'running';
  }

  sleep(): void {
    void this.context?.suspend().catch(() => undefined);
  }

  volumes(effects: number, farts: number): void {
    this.levels = { effects, farts };
    if (!this.context) return;
    this.buses.effects.gain.value = effects;
    this.buses.farts.gain.value = farts;
  }

  /** Everything goes quiet for a moment, a blink after now, so the last little sound is still heard. */
  duck(seconds: number): void {
    if (!this.context) return;
    const at = this.context.currentTime + 0.08;
    for (const name of ['effects', 'farts'] as const) {
      const { gain } = this.buses[name];
      const level = this.levels[name];
      gain.cancelScheduledValues(at);
      gain.setValueAtTime(level, at);
      gain.linearRampToValueAtTime(level * 0.03, at + 0.04);
      gain.setValueAtTime(level * 0.03, at + seconds - 0.1);
      gain.linearRampToValueAtTime(level, at + seconds - 0.08);
    }
  }

  private build(context: AudioContext): void {
    const squeeze = context.createDynamicsCompressor();
    squeeze.threshold.value = -14;
    squeeze.ratio.value = 5;
    squeeze.attack.value = 0.002;
    squeeze.connect(context.destination);
    const bus = (level: number) => {
      const g = context.createGain();
      g.gain.value = level;
      g.connect(squeeze);
      return g;
    };
    this.buses = { effects: bus(this.levels.effects), farts: bus(this.levels.farts) };
    this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = this.rng.next() * 2 - 1;
    const rate = 22050;
    this.farts = VOICES.map((v) =>
      Array.from({ length: VARIANTS }, () => {
        const samples = makeFart(v, rate, this.rng);
        const buffer = context.createBuffer(1, samples.length, rate);
        buffer.copyToChannel(samples, 0);
        return buffer;
      }),
    );
  }

  private fade(gain: number, seconds: number, delay: number, bus: Bus): [AudioContext, GainNode, number] | null {
    const c = this.context;
    if (!c || c.state !== 'running') return null;
    const at = c.currentTime + delay;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    g.connect(this.buses[bus]);
    return [c, g, at];
  }

  tone({ wave = 'square', from, to = from, seconds, gain = 0.2, delay = 0 }: Tone): void {
    const made = this.fade(gain, seconds, delay, 'effects');
    if (!made) return;
    const [c, g, at] = made;
    const o = c.createOscillator();
    o.type = wave;
    const wobble = 1 + (this.rng.next() - 0.5) * 0.06;
    o.frequency.setValueAtTime(from * wobble, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to * wobble), at + seconds);
    o.connect(g);
    o.start(at);
    o.stop(at + seconds + 0.02);
  }

  hiss({ from, to = from, seconds, gain = 0.2, type = 'bandpass', q = 1, delay = 0 }: Hiss): void {
    const made = this.fade(gain, seconds, delay, 'effects');
    if (!made) return;
    const [c, g, at] = made;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + seconds);
    n.connect(f).connect(g);
    n.start(at, this.rng.next() * 0.5);
    n.stop(at + seconds + 0.02);
  }

  /** `size` above 1 is lower and longer. */
  fart(voice: number, size = 1, gain = 0.9): void {
    const c = this.context;
    const buffer = this.farts[voice]?.[this.rng.int(0, VARIANTS - 1)];
    if (!c || c.state !== 'running' || !buffer) return;
    const s = c.createBufferSource();
    s.buffer = buffer;
    s.playbackRate.value = (1 / size) * (0.94 + this.rng.next() * 0.12);
    const g = c.createGain();
    g.gain.value = gain;
    s.connect(g).connect(this.buses.farts);
    s.start();
  }

  /** One "ha": a buzzy throat through two mouth shaped filters. */
  ha(pitch: number, gain: number, delay = 0): void {
    const made = this.fade(gain, 0.2, delay, 'effects');
    if (!made) return;
    const [c, g, at] = made;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(pitch * 1.25, at);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.8, at + 0.2);
    for (const [hz, amount] of [
      [720, 1.6],
      [1180, 1.1],
    ] as const) {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = hz;
      f.Q.value = 5;
      const a = c.createGain();
      a.gain.value = amount;
      o.connect(f).connect(a).connect(g);
    }
    o.start(at);
    o.stop(at + 0.22);
    this.hiss({ from: 1800, seconds: 0.07, gain: gain * 0.3, delay });
  }
}
