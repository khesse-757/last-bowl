import type { Sheet } from '../render/sheet';
import { farOf } from '../sim/scenes';
import { CAUSE, FOE } from '../sim/state';
import type { World } from '../sim/world';
import { button, el } from './dom';

/** What got you, and what it has to say about it. */
const ENDS: Readonly<Record<number, readonly [string, string]>> = {
  [FOE.sock]: ['A Gym Sock', 'Beaten by laundry. It happens to the best of us.'],
  [FOE.cologne]: ['Too Much Cologne', 'He says you smell stressed.'],
  [FOE.cheese]: ['The Old Cheese', 'Aged better than you did.'],
  [FOE.halfCheese]: ['Half a cheese', 'Not even a whole one.'],
  [FOE.raccoon]: ['A Compost Raccoon', 'He has your wallet too.'],
  [FOE.rat]: ['A Lid Rat', 'Put a lid on it, he said.'],
  [FOE.duster]: ['A Little Duster', 'Now with fresh pine scent.'],
  [FOE.can]: ['A Bean Can', 'You panicked. It was a bean.'],
  [FOE.flies]: ['Fruit flies', 'They think you are ripe.'],
  [FOE.washer]: ['The Dishwasher', 'Rinse. Repeat. Mostly repeat.'],
  [FOE.crop]: ['The Crop Duster', 'The raccoon would like you to rate your flight.'],
  [CAUSE.stink]: ['The Stink', 'It was not you this time.'],
  [CAUSE.fall]: ['The ground', 'Gravity still works. Good to know.'],
  [CAUSE.plate]: ['A plate', 'Service with a smile.'],
  [CAUSE.foam]: ['Hot foam', 'Squeaky clean, and also down.'],
  [CAUSE.cloud]: ['Cologne, in the air', 'Eau de Defeat.'],
  [CAUSE.blast]: ['A bean explosion', 'Good for your heart, they said.'],
  [CAUSE.pine]: ['A pine freshener', 'New car smell. Old car luck.'],
  [CAUSE.egg]: ['A rotten egg', 'Best before last spring.'],
  [CAUSE.pellet]: ['A Stink Bug', 'He practiced all week.'],
  [CAUSE.bomb]: ['A pine bomb', 'Mountain breeze, direct hit.'],
  [CAUSE.shutter]: ['A window', 'Somebody is trying to sleep.'],
};

export const endOf = (cause: number): readonly [string, string] => ENDS[cause] ?? ['Something smelly', 'Nobody saw anything.'];

/** Out of bowls: a broken one, a joke, how far it went, and the way back in. */
export function overScreen(
  w: World,
  sheets: Readonly<Record<string, Sheet>>,
  best: number,
  again: () => void,
  leave: () => void,
): HTMLElement {
  const who = [...w.heroes].filter((h) => h.on).sort((a, b) => a.hp - b.hp)[0];
  const [name, joke] = endOf(who?.hitBy ?? 0);
  const night = !w.room.scene;
  const far = night
    ? `You reached wave ${w.run.wave}. Best run: wave ${Math.max(best, w.run.wave)}.`
    : `${w.room.title}, ${Math.round(farOf(w) * 100)} percent of the way.`;
  const pic = el('canvas', 'broken');
  Object.assign(pic, { width: 40, height: 30 });
  const sheet = sheets.bigbowl;
  const frame = sheet?.color[sheet.info.clips.crack?.frames[1] ?? 0]?.frame;
  const image = sheet?.color[0]?.source.resource as CanvasImageSource | undefined;
  if (sheet && frame && image) pic.getContext('2d')?.drawImage(image, frame.x, frame.y + sheet.info.h - 30, sheet.info.w, 30, 0, 0, sheet.info.w, 30); // prettier-ignore
  const go = button(night ? 'Go again' : 'Try again', again, 'main');
  const panel = el('div', 'panel over', '', el('h2', '', 'OUT OF RAMEN'), pic, el('h3', '', joke), el('p', '', `Last seen near: ${name}.`), el('p', 'far', far)); // prettier-ignore
  panel.append(el('div', 'row', '', go, button('Leave', leave)));
  return el('section', 'screen shade', '', panel);
}
