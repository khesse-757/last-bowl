export const FLOOR = 234;

export interface Platform {
  x: number;
  y: number;
  w: number;
}

export interface Room {
  name: 'kitchen' | 'rooftop' | 'street';
  title: string;
  width: number;
  /** How thick the stink is, 0 to 1. */
  fog: number;
  platforms: readonly Platform[];
  start: number;
  /** Practice rooms refill gas faster and never end. */
  practice: boolean;
}

export const ROOMS: readonly Room[] = [
  { name: 'kitchen', title: 'The Back Room', width: 800, fog: 0.62, platforms: [], start: 300, practice: true },
  {
    name: 'rooftop',
    title: 'The Rooftop',
    width: 960,
    fog: 0.6,
    platforms: [
      { x: 150, y: 184, w: 100 },
      { x: 286, y: 138, w: 96 },
      { x: 432, y: 184, w: 110 },
      { x: 432, y: 92, w: 110 },
      { x: 590, y: 138, w: 96 },
      { x: 722, y: 184, w: 100 },
    ],
    start: 90,
    practice: true,
  },
  { name: 'street', title: 'The Street', width: 960, fog: 0.72, platforms: [], start: 480, practice: false },
];
