import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadSettings, saveSettings } from '../src/game/settings';

let disk: Record<string, string>;
const old = (settings: object) => (disk['lastbowl.save.v1'] = JSON.stringify({ settings, bestWave: 7 }));
beforeEach(() => {
  disk = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => void (disk[k] = v) });
});
afterEach(() => vi.unstubAllGlobals());

it('who had Original keeps it, everybody else gets Arcade', () => {
  expect(loadSettings().vibe).toBe('arcade');
  old({ original: true, music: 0.3 });
  expect(loadSettings()).toMatchObject({ vibe: 'original', music: 0.3 });
  old({ original: false });
  expect(loadSettings().vibe).toBe('arcade');
  old({ vibe: 'polka' });
  expect(loadSettings().vibe).toBe('arcade');
});

it('a choice is kept, and wins over the old switch', () => {
  old({ original: true });
  saveSettings({ ...loadSettings(), vibe: 'lofi' });
  expect(loadSettings().vibe).toBe('lofi');
  expect(disk['lastbowl.save.v1']).toContain('"bestWave":7');
});
