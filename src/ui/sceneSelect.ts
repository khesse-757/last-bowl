import { readPads } from '../input/gamepad';
import type { Sheet } from '../render/sheet';
import { STEP } from '../sim/scenes/finale';
import { SCENE_ROOMS } from '../sim/scenes/rooms';
import type { Choices } from './choices';
import { button, el } from './dom';
import { copyButton } from './rating';
import { seatRow, seatsReady } from './seats';

/** Where the levels start. The last fight is long, so it has more than one way in. */
export const LEVELS: readonly { title: string; words: string; scene: number; part: number }[] = [
  ...SCENE_ROOMS.map((room, i) => ({ title: room.title, words: room.words ?? '', scene: i + 1, part: 0 })),
  { title: 'Blue Moon', words: 'It takes the street apart', scene: 8, part: STEP.siege },
  { title: 'On the moon', words: 'Run, and do not look down', scene: 8, part: STEP.surface },
  { title: 'Inside the moon', words: 'Four strings, two eyes', scene: 8, part: STEP.inside },
  { title: 'The last stand', words: 'Everybody lands one', scene: 8, part: STEP.stand },
];

/** Level Select: any level, with any hero and any mix of robots. `rates` adds the button that copies the scores of `?scenes`. */
export function sceneSelect(
  now: Choices,
  sheets: Readonly<Record<string, Sheet>>,
  go: (scene: number, part: number) => void,
  back: () => void,
  spice: HTMLElement,
  rates = false,
): HTMLElement {
  const note = el('p');
  const seats = seatRow(now.seats, sheets, () => readPads().length);
  const list = el('div', 'scene-list');
  LEVELS.forEach((level) => {
    const b = button(level.part ? level.title : `${level.scene}. ${level.title}`, () => {
      if (seatsReady(now.seats, readPads().length)) go(level.scene, level.part);
      else {
        note.textContent = 'Press a button on the gamepad, or give that seat to a robot.';
        note.scrollIntoView();
      }
    });
    b.append(el('small', '', level.words));
    list.append(b);
  });
  const top = el('div', 'rooms-top levels-top', '', button('Back', back), el('h2', '', 'Level Select'), spice);
  const panel = el('div', 'panel rooms', '', top, seats.root, list, note);
  if (rates) panel.append(copyButton());
  return el('section', 'screen shade', '', panel);
}
