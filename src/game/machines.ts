import { MEDALS as FRESH_MEDALS } from '../sim/scenes/fresh';
import { FRESH, RUSH, STORM } from '../sim/scenes/rooms';
import { scoreOf } from '../sim/scenes/rush';
import { STORM as WENT } from '../sim/scenes/storm';
import type { World } from '../sim/world';
import { laundry, roofs, sky4, street, type Backdrop } from '../ui/arcadeScreens';
import type { Scene } from '../ui/scenes';

/** A machine in the corner of the shop. Another one is one more entry here. */
export interface Machine {
  id: string;
  title: string;
  /** One line that says what to do. */
  words: string;
  /** What it starts: a room of `ROOMS`, or a scene. */
  room?: number;
  scene?: number;
  /** What counts in it, and how that is said. */
  score: (w: World) => number;
  says: (n: number) => string;
  /** What bronze, silver and gold cost. */
  medals: readonly [number, number, number];
  /** What happens on its screen, and where. */
  picture: Scene;
  behind: Backdrop;
  /** One line under the result. */
  after: (w: World) => string;
}

const points = (n: number): string => n.toLocaleString('en-US');

export const MACHINES: readonly Machine[] = [
  {
    id: 'night', title: 'Late Night', words: 'Waves on the street', room: 2,
    score: (w) => w.run.bestWave, says: (n) => `Wave ${n}`, medals: [4, 7, 12],
    picture: { layers: [{ sheet: 'jarl', clips: ['melee1', 'melee2', 'idle'], x: -26 }, { sheet: 'sock', clips: ['hop', 'idle', 'hurt'], x: 22, face: -1, stay: true }, { sheet: 'sock', clips: ['hop'], x: 50, face: -1, stay: true }] }, behind: street,
    after: () => '',
  },
  {
    id: 'rush', title: 'Rooftop Rush', words: 'Get every lantern', scene: RUSH,
    score: scoreOf, says: (n) => `${Math.min(n, 100)} of 100`, medals: [50, 75, 90],
    picture: { layers: [{ sheet: 'spider', clips: ['crouch', 'jump', 'jump', 'land'], x: -46, hop: 30, vx: 1.5 }] }, behind: roofs,
    after: (w) => `Longest chain: ${w.run.c}`,
  },
  {
    id: 'storm', title: 'Sock Storm', words: 'Hit every sock', scene: STORM,
    score: (w) => w.run.d, says: points, medals: [5000, 15000, 40000],
    picture: { layers: [{ sheet: 'sock', clips: ['hop'], x: -46, stay: true }, { sheet: 'sock', clips: ['hop'], x: 46, face: -1, from: 8, stay: true }, { sheet: 'ink', clips: ['emote', 'idle'], stay: true }] }, behind: laundry,
    after: (w) => (w.run.part === WENT.won ? 'You made it. That counts double.' : 'The laundry won this time.'),
  },
  {
    id: 'air', title: 'Clear the Air', words: 'Fly on your fart', scene: FRESH,
    score: (w) => w.run.d,
    says: points, medals: FRESH_MEDALS,
    picture: { layers: [{ sheet: 'coach', clips: ['jump'], x: -16, stay: true }, { sheet: 'coach', clips: ['jump'], x: -900 }] }, behind: sky4,
    after: (w) => `Group ${w.run.wave}, longest chain ${w.run.c}`,
  },
]; // prettier-ignore

export const machineOf = (scene: number): Machine | undefined => MACHINES.find((m) => m.scene === scene);
export const medalFor = (m: Machine, score: number): number => m.medals.filter((n) => score >= n).length;
export const MEDAL_NAMES = ['', 'Bronze', 'Silver', 'Gold'] as const;
