import { readPads } from '../input/gamepad';
import type { Sheet } from '../render/sheet';
import { SCENE_ROOMS } from '../sim/scenes/rooms';
import type { Choices } from './choices';
import { button, el } from './dom';
import { copyButton } from './rating';
import { seatRow, seatsReady } from './seats';

/** `?scenes`: any scene, with any hero and any mix of robots. */
export function sceneSelect(
  now: Choices,
  sheets: Readonly<Record<string, Sheet>>,
  go: (scene: number) => void,
  back: () => void,
  spice: HTMLElement,
): HTMLElement {
  const note = el('p', '', 'Pick who plays, then a scene.');
  const seats = seatRow(now.seats, sheets, () => readPads().length);
  const list = el('div', 'scene-list');
  SCENE_ROOMS.forEach((room, i) => {
    const b = button(`${i + 1}. ${room.title}`, () => {
      if (seatsReady(now.seats, readPads().length)) go(i + 1);
      else note.textContent = 'Press a button on the gamepad, or give that seat to a robot.';
    });
    b.append(el('small', '', room.words));
    list.append(b);
  });
  const top = el('div', 'rooms-top', '', button('Back', back), el('h2', '', 'Last Call'), copyButton());
  return el('section', 'screen shade', '', el('div', 'panel rooms', '', top, seats.root, spice, list, note));
}
