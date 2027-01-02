import { FOE } from './state';

const { sock, cologne, cheese, bug, raccoon, rat, duster, can, flies, washer, crop } = FOE;

export interface Wave {
  title: string;
  /** One line of help, or of nonsense. */
  small: string;
  /** Who, in what order. Repeated until there are enough of them. Never more than three kinds. */
  who: readonly number[];
  count: number;
  boss?: number;
}

/** Twelve ideas, then the same again but meaner. Every third one ends with something big, every sixth with the Old Cheese. */
export const WAVES: readonly Wave[] = [
  { title: 'LAUNDRY NIGHT', small: 'They hunt in pairs', who: [sock], count: 9 },
  { title: 'BEANS', small: 'Hit them. Then do not be there', who: [can, sock, sock], count: 11 },
  { title: 'CROP DUSTER', small: 'He has never been prouder', who: [sock], count: 4, boss: crop },
  { title: 'LOOK UP', small: 'And then look down again', who: [duster, bug, sock], count: 12 },
  { title: 'LIDS AND EGGS', small: 'Go over. Or send it back', who: [rat, raccoon], count: 10 },
  { title: 'THE OLD CHEESE', small: 'Do not breathe in', who: [sock], count: 5, boss: cheese },
  { title: 'DATE NIGHT', small: 'He is wearing all of it', who: [cologne, can, flies], count: 13 },
  { title: 'FIRING SQUAD', small: 'Jump. Duck. Complain', who: [bug, rat, bug], count: 12 },
  { title: 'DISH DUTY', small: 'It is your turn', who: [raccoon], count: 4, boss: washer },
  { title: 'FRUIT SALAD', small: 'It is moving', who: [flies, raccoon, duster], count: 14 },
  { title: 'RUSH HOUR', small: 'Everybody wants out at once', who: [sock, can, rat], count: 18 },
  { title: 'THE OLD CHEESE', small: 'He brought friends', who: [can, sock], count: 7, boss: cheese },
];
export const ROUND = WAVES.length;

export const waveOf = (wave: number): Wave => WAVES[(wave - 1) % ROUND] as Wave;
export const loopOf = (wave: number): number => Math.floor((wave - 1) / ROUND);

/** The first three are a warm up: fewer of them, slower, and a boss who is not at his best. Only once. */
const WARM = [
  { count: 0.55, speed: 0.8, boss: 1 },
  { count: 0.65, speed: 0.88, boss: 1 },
  { count: 0.75, speed: 0.94, boss: 0.65 },
] as const;
const COLD = { count: 1, speed: 1, boss: 1 } as const;
export const warmUp = (wave: number): { count: number; speed: number; boss: number } => WARM[wave - 1] ?? COLD;

/** Everybody who comes in this wave, in order. A boss goes first. */
export function waveList(wave: number, crew: number): number[] {
  const { who, count, boss } = waveOf(wave);
  const n = Math.round(count * warmUp(wave).count * (1 + (crew - 1) * 0.4)) + loopOf(wave) * 4;
  const rest = Array.from({ length: n }, (_, i) => who[i % who.length] as number);
  return boss === undefined ? rest : [boss, ...rest];
}
