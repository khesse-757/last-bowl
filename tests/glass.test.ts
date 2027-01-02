import { afterEach, describe, expect, it, vi } from 'vitest';
import { fillScreen, holdSideways } from '../src/game/fullscreen';
import { layGlass, onGlass, turnEdges } from '../src/input/glass';

describe('an upright phone', () => {
  const g = layGlass(390, 760, true);

  it('draws the game sideways, and only on a device that is held', () => {
    expect(g).toMatchObject({ width: 760, height: 390, turned: true });
    expect(layGlass(390, 760, false)).toMatchObject({ width: 390, height: 760, turned: false });
    expect(layGlass(760, 390, true).turned).toBe(false);
  });

  it('puts every corner of the page on the right corner of the game', () => {
    expect(onGlass({ clientX: 390, clientY: 0 }, g)).toEqual({ x: 0, y: 0 });
    expect(onGlass({ clientX: 390, clientY: 760 }, g)).toEqual({ x: 760, y: 0 });
    expect(onGlass({ clientX: 0, clientY: 0 }, g)).toEqual({ x: 0, y: 390 });
    expect(onGlass({ clientX: 12, clientY: 34 }, layGlass(760, 390, true))).toEqual({ x: 12, y: 34 });
  });

  it('turns the other way for somebody who held it with the top on the right', () => {
    const o = layGlass(390, 760, true, true);
    expect(onGlass({ clientX: 0, clientY: 760 }, o)).toEqual({ x: 0, y: 0 });
    expect(onGlass({ clientX: 390, clientY: 0 }, o)).toEqual({ x: 760, y: 390 });
    expect(turnEdges({ top: 47, right: 0, bottom: 34, left: 0 }, true)).toEqual({ top: 0, right: 47, bottom: 0, left: 34 });
    expect(layGlass(760, 390, true, true).other).toBe(false);
  });

  it('keeps clear of the notch, which is now on the left', () => {
    expect(turnEdges({ top: 47, right: 0, bottom: 34, left: 0 })).toEqual({ top: 0, right: 34, bottom: 0, left: 47 });
  });
});

describe('filling the screen', () => {
  afterEach(() => vi.unstubAllGlobals());
  const phone = (page: object, orientation?: object) => {
    vi.stubGlobal('navigator', { maxTouchPoints: 5 });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('document', { documentElement: page });
    vi.stubGlobal('screen', { orientation });
  };
  const settle = () => new Promise((ok) => setTimeout(ok));

  it('locks the screen sideways in the same tap, but only for a game', async () => {
    const lock = vi.fn(() => Promise.resolve());
    phone({ requestFullscreen: () => Promise.resolve() }, { lock });
    fillScreen();
    await settle();
    expect(lock).not.toHaveBeenCalled();
    fillScreen(true);
    await settle();
    expect(lock).toHaveBeenCalledWith('landscape');
  });

  it('says nothing when the browser refuses or has no idea', async () => {
    const no = () => Promise.reject(new Error('no'));
    const boom = () => {
      throw new Error('boom');
    };
    for (const page of [{}, { requestFullscreen: no }, { requestFullscreen: boom }, { webkitRequestFullscreen: () => undefined }])
      for (const way of [undefined, {}, { lock: no }, { lock: boom }]) {
        phone(page, way);
        expect(() => fillScreen(true)).not.toThrow();
        expect(() => holdSideways(true)).not.toThrow();
        expect(() => holdSideways(false)).not.toThrow();
        await settle();
      }
  });
});
