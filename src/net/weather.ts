import { Rng } from '../sim/rng';
import type { Line, Weather } from './line';

/** `?net=150,40,5` makes this device's network as bad as that: delay and jitter in milliseconds one way, loss in percent. A fourth number is how often, in seconds, it dies for a whole second. */
/** Only for bad weather, never for the game. */
const rng = new Rng(Math.floor(performance.now() * 1000) >>> 0);

export function weatherFrom(search: string): (Weather & { dead: number }) | null {
  const raw = new URLSearchParams(search).get('net');
  if (raw === null) return null;
  const [delay = 0, jitter = 0, loss = 0, dead = 0] = raw.split(',').map((v) => Math.max(0, Number(v) || 0));
  return { delay: Math.min(2000, delay), jitter: Math.min(1000, jitter), loss: Math.min(0.9, loss / 100), dead };
}

/** A real line with bad weather in front of it, both ways. */
export function inWeather(line: Line, w: Weather & { dead: number }): Line {
  const from = performance.now();
  const dead = () => w.dead > 0 && (performance.now() - from) % (w.dead * 1000) > w.dead * 1000 - 1000;
  const trip = () => w.delay + rng.next() * w.jitter;
  let sent = 0;
  let got = 0;
  const later = (last: number): number =>
    Math.max(last, performance.now() + trip() + (rng.next() < w.loss ? w.delay * 2 : 0) + (dead() ? 1000 : 0));
  const out: Line = {
    fast: (b) => {
      const copy = b.slice();
      if (rng.next() >= w.loss && !dead()) setTimeout(() => line.fast(copy), trip());
    },
    sure: (t) => {
      sent = later(sent);
      setTimeout(() => line.sure(t), sent - performance.now());
    },
    onFast: () => undefined,
    onSure: () => undefined,
    onGone: () => undefined,
    get open() {
      return line.open;
    },
    close: () => setTimeout(() => line.close(), w.delay),
  };
  line.onFast = (b) => {
    const copy = b.slice();
    if (rng.next() >= w.loss && !dead()) setTimeout(() => out.onFast(copy), trip());
  };
  line.onSure = (t) => {
    got = later(got);
    setTimeout(() => out.onSure(t), got - performance.now());
  };
  line.onGone = () => out.onGone();
  return out;
}
