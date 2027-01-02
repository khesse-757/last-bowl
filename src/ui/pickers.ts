import type { Settings } from '../game/settings';
import { canTouch, glass, onGlass } from '../input/glass';
import { LAYOUTS } from '../input/layouts';
import type { Sheet } from '../render/sheet';
import { button, choice, el } from './dom';
import type { Seat } from './choices';
import { pageScreen } from './page';
import { crewPicker, seatsReady } from './seats';
import { vibeList } from './vibePicker';

/** How hard the game hits back. The same row wherever somebody starts to play. */
export const spiceRow = (now: number, pick: (v: number) => void): HTMLElement =>
  el('div', 'spice', '', el('b', '', 'Spice level'), choice('Spice level', [[0, 'Mild'], [1, 'Spicy'], [2, 'Ring of Fire']] as const, now, pick)); // prettier-ignore

export interface StartParts {
  title: string;
  /** One line about it. */
  words?: string;
  seats: Seat[];
  sheets: Readonly<Record<string, Sheet>>;
  spice?: HTMLElement;
  note?: (hero: number) => string;
  /** A line that depends on who comes along, such as the record of this crew. */
  crewNote?: () => string;
  /** The ways in. The first one is the big one. */
  ways: readonly { text: string; go: () => void; plain?: boolean }[];
  back: () => void;
}

/** Who plays, and off you go. The story and every machine have the same page. */
export function startPage(p: StartParts): HTMLElement {
  const news = el('p', 'news', '');
  const tell = () => (news.textContent = p.crewNote?.() ?? '');
  const crew = crewPicker(p.seats, p.sheets, { note: p.note, changed: tell });
  tell();
  const ways = p.ways.map((w, i) => {
    const b = button(w.text, () => {
      if (!w.plain && !seatsReady(p.seats)) return void (news.textContent = 'Press a button on the gamepad, or give him to a robot.');
      // the pictures may take a moment: say so
      if (!w.plain) b.textContent = 'Loading';
      w.go();
    }, i ? '' : 'main'); // prettier-ignore
    return b;
  });
  const body = [...(p.words ? [el('p', 'lead', p.words)] : []), crew.root, ...(p.spice ? [p.spice] : []), news];
  return pageScreen({ title: p.title, back: p.back, body, foot: el('div', 'foot-row', '', ...ways), name: 'start-page' });
}

/** Browsers do not understand a thumb on a slider once the page is turned, so there it follows the finger by our own hands. */
function slides(input: HTMLInputElement): void {
  const follow = (e: PointerEvent) => {
    const r = input.getBoundingClientRect();
    const [a, b] = [onGlass({ clientX: r.left, clientY: r.top }), onGlass({ clientX: r.right, clientY: r.bottom })];
    // the knob stops half of itself before both ends
    const [from, to] = [Math.min(a.x, b.x) + 8, Math.max(a.x, b.x) - 8];
    const share = Math.min(1, Math.max(0, (onGlass(e).x - from) / (to - from)));
    input.value = String(Number(input.min) + share * (Number(input.max) - Number(input.min)));
    input.dispatchEvent(new Event('input'));
  };
  input.addEventListener('pointerdown', (e) => {
    if (!glass.turned) return;
    e.preventDefault();
    input.setPointerCapture(e.pointerId);
    follow(e);
  });
  input.addEventListener('pointermove', (e) => glass.turned && input.hasPointerCapture(e.pointerId) && follow(e));
}

function slider(label: string, value: number, [min, max, step]: readonly [number, number, number], set: (v: number) => void): HTMLElement {
  const input = el('input');
  Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  input.addEventListener('input', () => set(Number(input.value)));
  slides(input);
  return el('label', 'field', '', el('span', '', label), input);
}

export function settingsScreen(s: Settings, changed: (key: keyof Settings) => void, back: () => void): HTMLElement {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    s[key] = value;
    changed(key);
  };
  const pick = <K extends keyof Settings>(label: string, key: K, options: readonly (readonly [Settings[K], string])[]) =>
    el(
      'div',
      'field',
      '',
      el('span', '', label),
      choice(label, options, s[key], (v) => set(key, v)),
    );
  const sound = pick('Sound', 'sound', [[true, 'On'], [false, 'Off']]); // prettier-ignore
  const group = (title: string, ...rows: Node[]) => el('section', 'group', '', el('h3', '', title), ...rows);
  const body = [
    group('Vibe', vibeList(s.vibe, (v) => {
      set('vibe', v);
      // whoever picks music wants to hear it
      if (!s.sound) sound.querySelector('button')?.click();
    })),
    group('Loudness', sound,
      slider('Music', s.music, [0, 1, 0.05], (v) => set('music', v)),
      slider('Effects', s.effects, [0, 1, 0.05], (v) => set('effects', v)),
      slider('Farts', s.farts, [0, 1, 0.05], (v) => set('farts', v))),
    group('Controls',
      pick('Aim Help', 'aimHelp', [[true, 'On'], [false, 'Off']]),
      pick('Stick side', 'leftHanded', [[false, 'Left'], [true, 'Right']]),
      slider('Button size', s.buttonSize, [0.8, 1.25, 0.05], (v) => set('buttonSize', v)),
      pick('Keyboard', 'keys', LAYOUTS.map((l, i) => [i, l.name] as const))),
    group('Picture',
      ...(canTouch() ? [pick('Menus', 'sideways', [[true, 'Sideways'], [false, 'Turn with the phone']])] : []),
      pick('Show the time', 'clock', [[true, 'On'], [false, 'Off']]),
      slider('Screen shake', s.shake, [0, 1.5, 0.1], (v) => set('shake', v)),
      pick('Flashes', 'reduceFlash', [[false, 'Full'], [true, 'Less']])),
  ]; // prettier-ignore
  return pageScreen({ title: 'Settings', back, body, name: 'settings-page' });
}
