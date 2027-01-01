import { FRESH, STORM } from '../sim/scenes/rooms';

/** A machine in the corner of the shop. Another one is one more entry here. */
export interface Machine {
  id: string;
  title: string;
  /** One line that says what to do. */
  words: string;
  /** What it starts: a room of `ROOMS`, or a scene. */
  room?: number;
  scene?: number;
}

export const MACHINES: readonly Machine[] = [
  { id: 'night', title: 'Late Night', words: 'Waves on the street', room: 2 },
  { id: 'storm', title: 'Sock Storm', words: 'Hit every sock', scene: STORM },
  { id: 'air', title: 'Clear the Air', words: 'No fists, only farts', scene: FRESH },
];
