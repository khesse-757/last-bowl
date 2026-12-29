import { BufferImageSource } from 'pixi.js';
import type { Rng } from '../sim/rng';

const SIZE = 256;

/** Four channels of soft noise that tiles, made once at start so nothing has to download. */
export function makeNoise(rng: Rng): BufferImageSource {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let c = 0; c < 4; c++) {
    const total = new Float32Array(SIZE * SIZE);
    let weight = 0;
    for (const [cells, amp] of [
      [8, 1],
      [16, 0.55],
      [32, 0.3],
      [64, 0.14],
    ] as const) {
      addOctave(total, cells, amp, rng);
      weight += amp;
    }
    // averaging octaves crowds the middle, so stretch it back out
    for (let i = 0; i < total.length; i++) {
      const v = ((total[i] ?? 0) / weight - 0.5) * 1.75 + 0.5;
      data[i * 4 + c] = Math.max(0, Math.min(255, v * 255));
    }
  }
  return new BufferImageSource({
    resource: data,
    width: SIZE,
    height: SIZE,
    format: 'rgba8unorm',
    scaleMode: 'linear',
    addressMode: 'repeat',
    alphaMode: 'no-premultiply-alpha',
  });
}

function addOctave(out: Float32Array, cells: number, amp: number, rng: Rng): void {
  const grid = Float32Array.from({ length: cells * cells }, () => rng.next());
  const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)] ?? 0;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const step = SIZE / cells;
  for (let y = 0; y < SIZE; y++) {
    const gy = Math.floor(y / step);
    const ty = ease(y / step - gy);
    for (let x = 0; x < SIZE; x++) {
      const gx = Math.floor(x / step);
      const tx = ease(x / step - gx);
      const top = at(gx, gy) * (1 - tx) + at(gx + 1, gy) * tx;
      const low = at(gx, gy + 1) * (1 - tx) + at(gx + 1, gy + 1) * tx;
      const i = y * SIZE + x;
      out[i] = (out[i] ?? 0) + (top * (1 - ty) + low * ty) * amp;
    }
  }
}
