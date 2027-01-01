import type { Settings } from '../game/settings';
import { bestFor, type Waves } from '../game/waves';
import { onPads, readPads } from '../input/gamepad';
import type { Sheet } from '../render/sheet';
import { ROOMS } from '../sim/rooms';
import { keyText, LAYOUTS, type Guide } from '../input/layouts';
import { named } from './keycaps';
import { logo } from './start';
import { button, choice, el } from './dom';
import { seatRow, seatsReady } from './seats';
import type { Choices } from './choices';

export interface TitleWays {
  play: () => void;
  together: () => void;
  night: () => void;
  how: () => void;
  crew: () => void;
  stink: () => void;
  levels: () => void;
  settings: () => void;
}
export function titleScreen(
  { play, together, night, how, crew, stink, levels, settings }: TitleWays,
  waves: Waves,
  speaker: HTMLElement,
): HTMLElement {
  const late = button('Late Night', night);
  // the best wave there ever was, right where you can go and beat it
  late.append(waves.all ? el('small', 'best', `Best wave ${waves.all}`) : el('small', 'early', 'early'));
  // the ways to play in one column on the left, everything to look at along the bottom. The shop and the crew stay free
  const big = el('div', 'ways', '', button('Play', play, 'main'), button('Play Together', together), late);
  const small = el(
    'div',
    'looks',
    '',
    button('Level Select', levels),
    button('How to Play', how),
    button('Meet the Crew', crew),
    button('Meet the Stink', stink),
    button('Settings', settings),
  );
  return el('section', 'screen title', '', logo(), big, small, speaker);
}

const BLURBS = [
  'Practice every move on a dummy who does not mind.',
  'Jump around. Three toppings to try.',
  'Waves that get worse, then the Old Cheese.',
] as const;

export function roomScreen(
  now: Choices,
  sheets: Readonly<Record<string, Sheet>>,
  go: () => void,
  back: () => void,
  spice: HTMLElement,
  rooms = true,
  waves?: Waves,
): HTMLElement {
  const blurb = el('p', '', rooms ? BLURBS[now.room] : 'Last Call: eight small scenes and one large cheese.');
  const seats = seatRow(now.seats, sheets, () => readPads().length, waves && ((hero) => waves.hero[hero] ?? 0));
  const crew = waves && el('small', 'crew-best');
  const heading = el('h2', '', 'Who is playing?');
  const tell = () => {
    const heroes = now.seats.filter((s) => s.who !== 'off').map((s) => s.hero);
    const best = waves && heroes.length > 1 ? bestFor(waves, heroes) : 0;
    if (crew) crew.textContent = best ? `Best wave as a crew of ${heroes.length}: ${best}` : '';
  };
  tell();
  seats.root.addEventListener('click', tell);
  const quiet = onPads(() => seats.refresh());
  const start = () => {
    if (seatsReady(now.seats, readPads().length)) {
      quiet();
      // the pictures may take a moment: say so
      goButton.textContent = 'Loading';
      go();
    } else {
      blurb.classList.add('news');
      blurb.textContent = 'Press a button on the gamepad, or give that seat to a robot.';
    }
  };
  const goButton = button('Go', start, 'main');
  // both ways out sit beside the title, so four seats fit on the smallest phone
  const top = el(
    'div',
    'rooms-top',
    '',
    button('Back', () => (quiet(), back())),
    heading,
    goButton,
  );
  const panel = el('div', 'panel rooms', '', top);
  panel.append(
    seats.root,
    choice(
      'Room',
      ROOMS.filter((r) => !r.scene && !r.place).map((r, i) => [i, r.title] as const),
      now.room,
      (v) => {
        now.room = v;
        blurb.textContent = BLURBS[v] ?? '';
      },
    ),
    blurb,
  );
  if (!rooms) panel.children[2]?.remove();
  if (crew) heading.append(crew);
  panel.classList.toggle('late', !!waves);
  blurb.before(spice);
  return el('section', 'screen shade', '', panel);
}

/** How hard the game hits back. The same row wherever somebody starts to play. */
export const spiceRow = (now: number, pick: (v: number) => void): HTMLElement =>
  el('div', 'spice', 'Spice level', choice('Spice level', [[0, 'Mild'], [1, 'Spicy'], [2, 'Ring of Fire']] as const, now, pick)); // prettier-ignore

/** `news` says when somebody's gamepad is gone. */
export function pauseScreen(
  guide: Guide,
  news: () => string,
  resume: () => void,
  how: () => void,
  crew: () => void,
  settings: () => void,
  leave: () => void,
  speaker: HTMLElement,
): HTMLElement {
  const panel = el('div', 'panel', '', el('div', 'paused', '', el('h2', '', 'Paused'), speaker));
  panel.append(
    el(
      'div',
      'row',
      '',
      button('Resume', resume, 'main'),
      button('How to Play', how),
      button('Meet the Crew', crew),
      button('Settings', settings),
      button('Leave', leave),
    ),
  );
  const hint = el('p');
  panel.append(
    named(hint, () => {
      hint.textContent =
        news() ||
        (guide.device === 'touch'
          ? 'Stick down crouches. Tap your portrait to emote.'
          : keyText(
              guide,
              '{jump} jump, {smash} smash, {shoot} shoot, {support} support, {special} special, {down} crouch, {emote} emote',
            ));
    }),
  );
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
  const sound = el('div', 'sound', 'Sound', choice('Sound', [[true, 'On'], [false, 'Off']] as const, s.sound, (v) => set('sound', v))); // prettier-ignore
  const band = el('div', 'sound', 'Music', choice('Music', [[false, 'New'], [true, 'Original']] as const, s.original, (v) => set('original', v))); // prettier-ignore
  const panel = el('div', 'panel', '', el('div', 'settings-top', '', el('h2', '', 'Settings'), band, sound));
  const grid = el('div', 'settings');
  grid.append(
    slider('Music volume', s.music, [0, 1, 0.05], (v) => set('music', v)),
    slider('Effects volume', s.effects, [0, 1, 0.05], (v) => set('effects', v)),
    slider('Fart volume', s.farts, [0, 1, 0.05], (v) => set('farts', v)),
    slider('Screen shake', s.shake, [0, 1.5, 0.1], (v) => set('shake', v)),
    slider('Button size', s.buttonSize, [0.8, 1.25, 0.05], (v) => set('buttonSize', v)),
    el('div', 'field', 'Stick side', choice('Stick side', [[false, 'Left'], [true, 'Right']] as const, s.leftHanded, (v) => set('leftHanded', v))), // prettier-ignore
    el('div', 'field', 'Flashes', choice('Flashes', [[false, 'Full'], [true, 'Less']] as const, s.reduceFlash, (v) => set('reduceFlash', v))), // prettier-ignore
    el('div', 'field', 'Aim Help', choice('Aim Help', [[true, 'On'], [false, 'Off']] as const, s.aimHelp, (v) => set('aimHelp', v))), // prettier-ignore
  );
  const keys = LAYOUTS.map((l, i) => [i, l.name] as const);
  const last = el(
    'div',
    'field wide',
    'Keyboard',
    choice('Keyboard', keys, s.keys, (v) => set('keys', v)),
  );
  last.append(button('Done', done, 'main'));
  grid.append(last);
  panel.append(grid);
  return el('section', 'screen shade', '', panel);
}
