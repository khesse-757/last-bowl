import { FOE } from '../sim/state';

export const FOE_NAMES: Readonly<Record<number, string>> = {
  [FOE.sock]: 'Gym Sock',
  [FOE.cologne]: 'Too Much Cologne',
  [FOE.cheese]: 'The Old Cheese',
  [FOE.halfCheese]: 'Slightly Less Old Cheese',
  [FOE.bug]: 'Stink Bug',
  [FOE.raccoon]: 'Compost Raccoon',
  [FOE.rat]: 'Lid Rat',
  [FOE.duster]: 'Little Duster',
  [FOE.can]: 'Bean Can',
  [FOE.flies]: 'Fruit Fly Cloud',
  [FOE.washer]: 'The Dishwasher',
  [FOE.crop]: 'The Crop Duster',
  [FOE.hog]: 'The Road Hog',
  [FOE.champ]: 'The Champ',
  [FOE.porta]: 'Porta Potty',
  [FOE.dog]: 'Wet Dog',
  [FOE.coo]: 'Big Coo',
  [FOE.moon]: 'Blue Moon',
};
/** Whose sheet has the picture. */
export const FOE_PICTURES: Readonly<Record<number, string>> = {
  [FOE.sock]: 'sock', [FOE.cologne]: 'cologne', [FOE.cheese]: 'cheese', [FOE.halfCheese]: 'half', [FOE.bug]: 'bug', [FOE.raccoon]: 'raccoon',
  [FOE.rat]: 'rat', [FOE.duster]: 'duster', [FOE.can]: 'can', [FOE.flies]: 'flies', [FOE.washer]: 'washer', [FOE.crop]: 'crop', [FOE.hog]: 'hog', [FOE.champ]: 'champ', [FOE.porta]: 'porta', [FOE.dog]: 'dog', [FOE.moon]: 'mooneye', [FOE.coo]: 'coo',
}; // prettier-ignore
