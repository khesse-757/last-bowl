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
  [FOE.duster]: ['A Little Duster', 'It was aiming for your nose.'],
  [FOE.can]: ['A Bean Can', 'You panicked. It was a bean.'],
  [FOE.flies]: ['Fruit flies', 'They think you are ripe.'],
  [FOE.washer]: ['The Dishwasher', 'Rinse. Repeat. Mostly repeat.'],
  [FOE.crop]: ['The Crop Duster', 'The raccoon would like you to rate your flight.'],
  [FOE.hog]: ['The Road Hog', 'He would like his plunger back.'],
  [FOE.champ]: ['The Champ', 'He says you did great. He means it.'],
  [FOE.dog]: ['A Wet Dog', 'He is sorry. He is always sorry.'],
  [FOE.coo]: ['Big Coo', 'You were too loud, and so was she.'],
  [FOE.moon]: ['Blue Moon', 'It only happens once in a while.'],
  [CAUSE.roll]: ['A roll of paper', 'Two ply. Still hurts.'],
  [CAUSE.gas]: ['The Champ, from behind', 'He winked. You saw him wink.'],
  [CAUSE.wheel]: ['A small cheese', 'It rolled a twenty.'],
  [CAUSE.grater]: ['A cheese grater', 'You looked better in one piece.'],
  [CAUSE.beam]: ['A laser', 'From a cheese. In space.'],
  [CAUSE.curd]: ['A blue curd', 'Squeaky. Heavy. Rude.'],
  [CAUSE.mold]: ['Blue mold', 'Your gas would have cleared it.'],
  [CAUSE.sky]: ['The sky', 'There was one bright spot in it.'],
  [CAUSE.junk]: ['Something he ran over', 'It used to be a traffic cone.'],
  [CAUSE.stink]: ['The Stink', 'It was not you this time.'],
  [CAUSE.sign]: ['A sign', 'It said to look up.'],
  [CAUSE.crumb]: ['A loose ledge', 'It was hanging on, too.'],
  [CAUSE.road]: ['The road', 'It goes on without you.'],
  [CAUSE.fondue]: ['Hot fondue', 'Dipped. Not stirred.'],
  [CAUSE.fall]: ['The ground', 'Gravity still works. Good to know.'],
  [CAUSE.plate]: ['A plate', 'Service with a smile.'],
  [CAUSE.foam]: ['Hot foam', 'Squeaky clean, and also down.'],
  [CAUSE.cloud]: ['Cologne, in the air', 'Eau de Defeat.'],
  [CAUSE.blast]: ['A bean explosion', 'Good for your heart, they said.'],
  [CAUSE.sneaker]: ['An old sneaker', 'One careful owner. No socks.'],
  [CAUSE.egg]: ['A rotten egg', 'Best before last spring.'],
  [CAUSE.pellet]: ['A Stink Bug', 'He practiced all week.'],
  [CAUSE.fork]: ['The cutlery', 'Wrong end first.'],
  [CAUSE.bag]: ['A bag of garbage', 'It was garbage day.'],
  [CAUSE.shutter]: ['A window', 'Somebody is trying to sleep.'],
};

export const endOf = (cause: number): readonly [string, string] => ENDS[cause] ?? ['Something smelly', 'Nobody saw anything.'];

/** The record of this crew, and the best there ever was if that is another one. */
export const bestWords = (mine: number, ever: number): string =>
  ever > mine ? `Your best: wave ${mine}. Best ever: wave ${ever}.` : `Best run: wave ${mine}.`;

/** Out of bowls: a broken one, a joke, how far it went, and the way back in. */
export function overScreen(
  w: World,
  sheets: Readonly<Record<string, Sheet>>,
  { best, ever, fresh }: { best: number; ever: number; fresh: boolean },
  again: () => void,
  leave: () => void,
): HTMLElement {
  const [name, joke] = endOf(w.run.last);
  const night = !w.room.scene;
  const far = night
    ? `You reached wave ${w.run.wave}. ${bestWords(Math.max(best, w.run.wave), ever)}`
    : `${w.room.title}, ${Math.round(farOf(w) * 100)} percent of the way.`;
  const pic = el('canvas', 'broken');
  const sheet = sheets.hugebowl;
  const frame = sheet?.color[sheet.info.clips.crack?.frames[1] ?? 0]?.frame;
  const image = sheet?.color[0]?.source.resource as CanvasImageSource | undefined;
  if (sheet && frame && image) {
    // the lower part, where the pieces are
    const high = 88;
    Object.assign(pic, { width: sheet.info.w, height: high });
    pic.getContext('2d')?.drawImage(image, frame.x, frame.y + sheet.info.h - high, sheet.info.w, high, 0, 0, sheet.info.w, high);
  }
  const go = button(night ? 'Go again' : 'Try again', again, 'main');
  const panel = el('div', 'panel over', '', el('h2', '', 'OUT OF RAMEN'), pic, el('h3', '', joke), el('p', '', `Last seen near: ${name}.`), el('p', 'far', far)); // prettier-ignore
  if (night && fresh) panel.querySelector('h2')?.replaceWith(el('h2', 'fresh', `NEW BEST! WAVE ${w.run.wave}`));
  panel.append(el('div', 'row', '', go, button('Leave', leave)));
  return el('section', 'screen shade', '', panel);
}
