import type { Settings } from '../game/settings';
import { ROOMS } from '../sim/rooms';
import { HERO } from '../sim/state';
import { button, choice, el } from './dom';

export interface Choices {
  hero: number;
  room: number;
  friend: boolean;
}

export function titleScreen(play: () => void, settings: () => void, best: number): HTMLElement {
  const h1 = el('h1', '', 'Fart Boyz');
  h1.append(el('small', '', 'The Last Bowl'));
  const row = el('div', 'row', '', button('Play', play, 'main'), button('Settings', settings));
  if (best) row.append(el('span', '', `Best wave ${best}`));
  return el('section', 'screen title', '', h1, row);
}

const BLURBS = [
  'Practice. A dummy who does not mind.',
  'Jump around. Three toppings to try.',
  'Waves that get worse, then the Old Cheese.',
] as const;

export function roomScreen(now: Choices, go: () => void, back: () => void): HTMLElement {
  const blurb = el('p', '', BLURBS[now.room]);
  const panel = el('div', 'panel', '', el('h2', '', 'Pick a hero and a room'));
  panel.append(
    choice('Hero', [[HERO.jarl, 'JARL, slow and huge'], [HERO.coach, 'COACH, quick and exact']] as const, now.hero, (v) => (now.hero = v)), // prettier-ignore
    choice(
      'Room',
      ROOMS.map((r, i) => [i, r.title] as const),
      now.room,
      (v) => {
        now.room = v;
        blurb.textContent = BLURBS[v] ?? '';
      },
    ),
    blurb,
    choice('Friend', [[false, 'Alone'], [true, 'With a robot friend']] as const, now.friend, (v) => (now.friend = v)), // prettier-ignore
    el('div', 'row', '', button('Back', back), button('Go', go, 'main')),
  );
  return el('section', 'screen shade', '', panel);
}

export function pauseScreen(resume: () => void, settings: () => void, leave: () => void): HTMLElement {
  const panel = el('div', 'panel', '', el('h2', '', 'Paused'));
  panel.append(el('div', 'row', '', button('Resume', resume, 'main'), button('Settings', settings), button('Leave', leave)));
  panel.append(el('p', '', 'Keys: WASD, J hit, Space jump, K big one'));
  return el('section', 'screen shade', '', panel);
}

function slider(label: string, value: number, [min, max, step]: readonly [number, number, number], set: (v: number) => void): HTMLElement {
  const input = el('input');
  Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  input.addEventListener('input', () => set(Number(input.value)));
  return el('label', 'field', label, input);
}

export function settingsScreen(s: Settings, changed: (key: keyof Settings) => void, done: () => void): HTMLElement {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    s[key] = value;
    changed(key);
  };
  const panel = el('div', 'panel', '', el('h2', '', 'Settings'));
  const grid = el('div', 'settings');
  grid.append(
    slider('Fart volume', s.farts, [0, 1, 0.05], (v) => set('farts', v)),
    slider('Effects volume', s.effects, [0, 1, 0.05], (v) => set('effects', v)),
    slider('Screen shake', s.shake, [0, 1.5, 0.1], (v) => set('shake', v)),
    slider('Button size', s.buttonSize, [0.8, 1.25, 0.05], (v) => set('buttonSize', v)),
    el('div', 'field', 'Stick side', choice('Stick side', [[false, 'Left'], [true, 'Right']] as const, s.leftHanded, (v) => set('leftHanded', v))), // prettier-ignore
    el('div', 'field', 'Flashes', choice('Flashes', [[false, 'Full'], [true, 'Less']] as const, s.reduceFlash, (v) => set('reduceFlash', v))), // prettier-ignore
  );
  panel.append(grid, el('div', 'row', '', button('Done', done, 'main')));
  return el('section', 'screen shade', '', panel);
}
