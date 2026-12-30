import { SCENE_ROOMS } from './scenes/rooms';
import rooftop from './rooftop.json';

export const FLOOR = 234;

export interface Platform {
  x: number;
  y: number;
  w: number;
}

export interface Room {
  name: 'kitchen' | 'rooftop' | 'street' | 'scene';
  /** A scene of Last Call, 1 to 8, its five words, and whose scenery it borrows until it has its own. */
  scene?: number;
  words?: string;
  place?: 'kitchen' | 'rooftop' | 'street' | 'plain';
  title: string;
  width: number;
  /** How thick the stink is, 0 to 1. */
  fog: number;
  platforms: readonly Platform[];
  start: number;
  /** How far up the room goes. 0 is one screen, a tower goes below zero. */
  top?: number;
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
    platforms: rooftop,
    start: 90,
    practice: true,
  },
  { name: 'street', title: 'The Street', width: 960, fog: 0.72, platforms: [], start: 480, practice: false },
  ...SCENE_ROOMS,
];
