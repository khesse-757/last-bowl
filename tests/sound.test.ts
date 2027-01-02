import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.resetModules();
});
const load = () => import('../src/game/settings');

it('starts with sound on and the music at 60 percent', async () => {
  const { loadSettings } = await load();
  expect(loadSettings()).toMatchObject({ sound: true, vibe: 'arcade', music: 0.6, effects: 0.8, farts: 1 });
});

it('keeps the switch and all three sliders over a reload, and the switch leaves the sliders alone', async () => {
  const before = await load();
  const s = before.loadSettings();
  Object.assign(s, { music: 0.25, effects: 0.5, farts: 0.75, sound: false, vibe: 'original' as const });
  before.saveSettings(s);
  vi.resetModules();
  const after = await load();
  expect(after).not.toBe(before);
  expect(after.loadSettings()).toMatchObject({ sound: false, vibe: 'original' as const, music: 0.25, effects: 0.5, farts: 0.75 });
});

it('a save from before there was music gets the new switch and slider, and keeps the rest', async () => {
  localStorage.setItem('lastbowl.save.v1', JSON.stringify({ settings: { effects: 0.3, farts: 0.4 } }));
  const { loadSettings } = await load();
  expect(loadSettings()).toMatchObject({ sound: true, music: 0.6, effects: 0.3, farts: 0.4 });
});
