import type { Room } from '../rooms';
import { ESCAPE_PLATFORMS, ROOF } from './escapeMap';
import painted from '../rooftop.json';
import { ROOFS as ROOFTOPS } from './rushCourse';

/** The first scene's number in ROOMS. */
export const FIRST_SCENE = 3;

/** Behind the last kitchen door: a room with one machine in it, and two shelves that do not stay. */
export const ARENA = { from: 1190, to: 1690, washer: 1590 } as const;
export const SHELVES = [{ x: 1320, y: 182, w: 104 }, { x: 1486, y: 154, w: 104 }] as const; // prettier-ignore

const step = (x: number, y: number, w: number) => ({ x, y, w });
/** The awnings painted on the rooftop backdrop, which comes round every 960 pixels. What looks solid is solid. */
const AWNINGS = [0, 960].flatMap((by) => painted.map((p) => ({ ...p, x: p.x + by }))).filter((p) => p.x < 1500 && p.x !== 1392);

/** The eight scenes of Last Call. `fog: 0`, because every scene has its own idea of what is dangerous. */
export const SCENE_ROOMS: readonly Room[] = [
  {
    name: 'scene', scene: 1, place: 'kitchen', title: 'The booth', words: 'Dinner goes very wrong', width: 860, fog: 0, practice: false, start: 250,
    platforms: [{ ...step(430, 180, 84), look: 'wood' }, { ...step(640, 152, 90), look: 'wood' }],
  },
  {
    name: 'scene', scene: 2, place: 'kitchen', title: 'The kitchen', words: 'Catch dinner in the kitchen', width: 1700, fog: 0, practice: false, start: 70,
    platforms: [step(150, 188, 120), step(300, 142, 110), step(450, 188, 100), step(990, 188, 84), step(1006, 138, 74), step(740, 160, 60)].map((p) => ({ ...p, look: 'wood' })),
  },
  {
    name: 'scene', scene: 3, place: 'plain', title: 'The fire escape', words: 'Climb or stink', width: 490, fog: 0, practice: false, start: 200, top: ROOF - 260,
    platforms: ESCAPE_PLATFORMS,
  },
  {
    name: 'scene', scene: 4, place: 'roofs', title: 'The rooftops', words: 'Two roads, four bells', width: 2400, fog: 0, practice: false, start: 70,
    platforms: [...AWNINGS,
      step(170, 186, 70), step(250, 140, 60), step(320, 100, 330), step(700, 100, 250), step(1000, 100, 170), step(620, 170, 50), step(1040, 170, 60),
      step(1210, 100, 260), step(1230, 170, 50),
      step(1850, 176, 74), step(2042, 176, 86), step(2250, 176, 74),
    ],
  },
  {
    name: 'scene', scene: 5, place: 'highway', title: 'The noodle truck', words: 'Fight on a moving truck', width: 1300, fog: 0, practice: false, start: 500,
    platforms: [],
  },
  {
    name: 'scene', scene: 6, place: 'oldtown', title: 'The block', words: 'Break the three machines', width: 2100, fog: 0, practice: false, start: 130,
    platforms: [
      step(80, 180, 330), step(80, 126, 330), step(150, 72, 260), step(430, 153, 50), step(560, 180, 300), step(600, 126, 260), step(900, 153, 50),
      step(1010, 180, 400), step(1010, 126, 330), step(1080, 72, 300),
    ],
  },
  {
    name: 'scene', scene: 7, place: 'street', title: 'The stoop', words: 'Everybody breathe', width: 760, fog: 0, practice: false, start: 70,
    platforms: [step(430, 216, 120), step(450, 198, 100)],
  },
  {
    name: 'scene', scene: 8, place: 'finale', title: 'The Big Cheese', words: 'One creature, five shapes', width: 760, fog: 0, practice: false, start: 190,
    platforms: [],
  },
]; // prettier-ignore

/** Not a scene of the story: forty five seconds of laundry, for whoever just finished a chapter. */
export const STORM = 9;
export const STORM_ROOM: Room = {
  name: 'scene', scene: STORM, place: 'street', title: 'Sock Storm', words: 'Hit everything. Do not get hit', width: 640, fog: 0, practice: false, start: 300, out: true, freeLives: true,
  platforms: [{ ...step(70, 172, 110), look: 'wood' }, { ...step(460, 172, 110), look: 'wood' }, { ...step(270, 128, 100), look: 'wood' }],
}; // prettier-ignore

/** The other bonus room: no fists, no cards, only gas. */
export const FRESH = 10;
export const FRESH_ROOM: Room = {
  name: 'scene', scene: FRESH, place: 'street', title: 'Clear the Air', words: 'Fly on your fart', width: 640, fog: 0.78, practice: false, start: 300, safe: true, onlyGas: true, freeLives: true,
  platforms: [],
}; // prettier-ignore

/** The Back Room as a noodle school. One person, one thing at a time. */
export const SCHOOL = 11;
export const SCHOOL_ROOM: Room = {
  name: 'scene', scene: SCHOOL, place: 'kitchen', title: 'Noodle School', width: 560, fog: 0, practice: false, start: 130, school: true,
  platforms: [{ ...step(318, 184, 104), look: 'wood' }],
}; // prettier-ignore

/** The machine on the roofs: one minute to the right, and a hundred lanterns. */
export const RUSH = 12;
export const RUSH_ROOM: Room = {
  name: 'scene', scene: RUSH, place: 'skyline', title: 'Rooftop Rush', words: 'Get every lantern', width: 7560, fog: 0, practice: false, start: 190, freeLives: true, safe: true,
  platforms: ROOFTOPS,
}; // prettier-ignore

/** Three chapters, and the scenes in them. After the last scene of each there is a results screen. */
export const CHAPTERS = [
  { name: 'Dinner Time', from: 1, to: 3 },
  { name: 'The Getaway', from: 4, to: 7 },
  { name: 'The Big Cheese', from: 8, to: 8 },
] as const;
