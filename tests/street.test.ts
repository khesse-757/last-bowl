import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('camera wrap', () => {
  it('is a whole number of streets, so fog holes never jump', () => {
    const text = readFileSync('src/render/street.ts', 'utf8');
    expect(text).toMatch(/CAMERA_WRAP = STREET_WIDTH \* \d+;/);
    const [, times] = /CAMERA_WRAP = STREET_WIDTH \* (\d+)/.exec(text) ?? [];
    // and whole noise tiles at every scale the shaders use (tenths and hundredths of 256)
    for (const scale of [0.75, 1.2, 1.3, 1.7, 2.6, 5]) expect(((960 * Number(times) * scale) / 256) % 1).toBeCloseTo(0, 5);
  });
});
