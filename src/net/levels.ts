import { FIRST_SCENE, FRESH, RUSH, STORM } from '../sim/scenes/rooms';
import { STEP } from '../sim/scenes/finale';

export interface Level {
  name: string;
  room: number;
  part: number;
}
/** What a crew can order, in the order of the menu. Blue Moon is the second half of the last scene, and worth an evening of its own. */
export const LEVELS: readonly Level[] = [
  { name: 'Last Call', room: FIRST_SCENE, part: 0 },
  { name: 'Kitchen', room: FIRST_SCENE + 1, part: 0 },
  { name: 'Fire Escape', room: FIRST_SCENE + 2, part: 0 },
  { name: 'Rooftops', room: FIRST_SCENE + 3, part: 0 },
  { name: 'The Truck', room: FIRST_SCENE + 4, part: 0 },
  { name: 'The Block', room: FIRST_SCENE + 5, part: 0 },
  { name: 'The Stoop', room: FIRST_SCENE + 6, part: 0 },
  { name: 'The Old Cheese', room: FIRST_SCENE + 7, part: 0 },
  { name: 'Blue Moon', room: FIRST_SCENE + 7, part: STEP.siege },
  { name: 'Late Night', room: 2, part: 0 },
  { name: 'Sock Storm', room: FIRST_SCENE + STORM - 1, part: 0 },
  { name: 'Rooftop Rush', room: FIRST_SCENE + RUSH - 1, part: 0 },
  { name: 'Clear the Air', room: FIRST_SCENE + FRESH - 1, part: 0 },
];
export const LATE_NIGHT = 9;
