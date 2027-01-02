import { it } from 'vitest';
import { fairWarnings } from './fairWarnings';

it.each([
  ['siege', 10, 8],
  ['ascent', 10, 10],
  ['inside', 10, 14],
  ['stand', 10, 16],
] as [string, number, number][])('%s: a warning is as long for somebody 150 ms away as it is for the host', fairWarnings);
