import { FRESH_ROOM, RUSH_ROOM, SCENE_ROOMS, SCHOOL_ROOM, STORM_ROOM } from './scenes/rooms';
import rooftop from './rooftop.json';

export const FLOOR = 234;

export interface Platform {
  x: number;
  y: number;
  w: number;
  /** Which drawing it gets, see `render/furniture.ts`. */
  look?: string;
}

export interface Room {
  name: 'kitchen' | 'rooftop' | 'street' | 'scene';
  /** A scene of Last Call, 1 to 8, its five words, and whose scenery it borrows until it has its own. */
  scene?: number;
  words?: string;
  place?: 'menu' | 'kitchen' | 'rooftop' | 'street' | 'highway' | 'oldtown' | 'finale' | 'roofs' | 'skyline' | 'plain';
  title: string;
  width: number;
  /** How thick the stink is, 0 to 1. */
  fog: number;
  platforms: readonly Platform[];
  start: number;
  /** How far up the room goes. 0 is one screen, a tower goes below zero. */
  top?: number;
  /** Feet and gas work in here, and nothing else. */
  onlyGas?: boolean;
  /** Practice rooms refill gas faster and never end. */
  practice: boolean;
  /** Somebody learns something in here, and nobody counts bowls. */
  school?: boolean;
  /** Whoever goes down is out until a friend helps him. It costs no bowl. */
  out?: boolean;
  /** No life can be lost in here, so nobody counts them. */
  freeLives?: boolean;
  /** Nobody can be hurt in here. */
  safe?: boolean;
}

/** Two porches with a floor above, a van, and a lamp post with a crossbar. */
const STREET: readonly Platform[] = [
  { x: 104, y: 180, w: 136, look: 'porch' },
  { x: 126, y: 128, w: 92, look: 'roof' },
  { x: 340, y: 176, w: 44, look: 'bar' },
  { x: 348, y: 122, w: 28, look: 'lamp' },
  { x: 584, y: 188, w: 96, look: 'van' },
  { x: 732, y: 180, w: 136, look: 'porch' },
  { x: 754, y: 128, w: 92, look: 'roof' },
];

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
  { name: 'street', title: 'The Street', width: 960, fog: 0.72, platforms: STREET, start: 480, practice: false },
  ...SCENE_ROOMS,
  STORM_ROOM,
  FRESH_ROOM,
  SCHOOL_ROOM,
  RUSH_ROOM,
  // nobody plays here: the street in front of the shop, behind the menu
  { name: 'scene', place: 'menu', title: 'Dandelion', width: 960, fog: 0, platforms: [], start: 600, practice: false },
];
export const MENU = ROOMS.length - 1;
