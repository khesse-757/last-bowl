import type { Room } from '../rooms';
import painted from '../rooftop.json';

/** The first scene's number in ROOMS. */
export const FIRST_SCENE = 3;

const step = (x: number, y: number, w: number) => ({ x, y, w });
/** The awnings painted on the rooftop backdrop, which comes round every 960 pixels. What looks solid is solid. */
const AWNINGS = [0, 960].flatMap((by) => painted.map((p) => ({ ...p, x: p.x + by }))).filter((p) => p.x < 1500 && p.x !== 1392);

/** How many floors the fire escape has, and which of them are only laundry lines. */
const FLOORS = 34;
const landingY = (i: number): number => 182 - i * 52;
const linesOnly = (i: number): boolean => i >= 12 && i < 20;
/** A zigzag of landings up the side of a building, with a hole in the middle. */
const LANDINGS = Array.from({ length: FLOORS }, (_, i) => i)
  .filter((i) => !linesOnly(i))
  .map((i) => step([60, 196, 320, 196][i % 4]!, landingY(i), [110, 90, 110, 90][i % 4]!));
/** Laundry lines where the landings are missing: x and y of the middle. */
export const LINES_AT = [12, 14, 16, 18].map((i, n) => [n % 2 ? 340 : 150, landingY(i)] as const);
export const ROOF = landingY(FLOORS);

/** The eight scenes of Last Call. `fog: 0`, because every scene has its own idea of what is dangerous. */
export const SCENE_ROOMS: readonly Room[] = [
  {
    name: 'scene', scene: 1, place: 'kitchen', title: 'The booth', words: 'Dinner goes very wrong', width: 860, fog: 0, practice: false, start: 250,
    platforms: [{ ...step(430, 180, 84), look: 'wood' }, { ...step(640, 152, 90), look: 'wood' }],
  },
  {
    name: 'scene', scene: 2, place: 'kitchen', title: 'The kitchen', words: 'Catch dinner in the kitchen', width: 1700, fog: 0, practice: false, start: 70,
    platforms: [step(150, 188, 120), step(300, 142, 110), step(450, 188, 100), step(990, 188, 84), step(1006, 138, 74), step(740, 160, 60), step(1270, 182, 100), step(1450, 150, 90)].map((p) => ({ ...p, look: 'wood' })),
  },
  {
    name: 'scene', scene: 3, place: 'plain', title: 'The fire escape', words: 'Climb or stink', width: 490, fog: 0, practice: false, start: 200, top: ROOF - 260,
    platforms: [step(0, 234, 490), ...LANDINGS, step(50, ROOF, 390)],
  },
  {
    name: 'scene', scene: 4, place: 'rooftop', title: 'The rooftops', words: 'Two roads, one door', width: 1720, fog: 0, practice: false, start: 70,
    platforms: [...AWNINGS,
      step(170, 186, 70), step(250, 140, 60), step(320, 100, 330), step(700, 100, 250), step(1000, 100, 170), step(620, 170, 50), step(1040, 170, 60),
      step(1210, 100, 260), step(1230, 170, 50),
    ],
  },
  {
    name: 'scene', scene: 5, place: 'street', title: 'The noodle truck', words: 'Fight on a moving truck', width: 760, fog: 0, practice: false, start: 340,
    platforms: [],
  },
  {
    name: 'scene', scene: 6, place: 'street', title: 'The block', words: 'Hunt the three vents', width: 1500, fog: 0, practice: false, start: 700,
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
    name: 'scene', scene: 8, place: 'street', title: 'The Old Cheese', words: 'Three fights, one cheese', width: 760, fog: 0, practice: false, start: 470,
    platforms: [],
  },
]; // prettier-ignore
