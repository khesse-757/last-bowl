import type { Texture } from 'pixi.js';
import { expect, it, vi } from 'vitest';
import { scenery } from '../src/render/sheet';

it('a lost or endless picture never stops the game, and a good one arrives', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const picture = {} as Texture;
  expect(await scenery('good.png', 50, () => Promise.resolve(picture))).toBe(picture);
  expect(await scenery('lost.png', 50, () => Promise.reject(new Error('404')))).toBeNull();
  expect(await scenery('endless.png', 20, () => new Promise(() => undefined))).toBeNull();
});
