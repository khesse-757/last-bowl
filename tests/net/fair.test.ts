import { it } from 'vitest';
import { fairWarnings } from './fairWarnings';

it.each([
  ['washer', 4, 1],
  ['coo', 6, 4],
  ['hog', 7, 2],
  ['champ', 8, 2],
] as [string, number, number][])('%s: a warning is as long for somebody 150 ms away as it is for the host', fairWarnings);
