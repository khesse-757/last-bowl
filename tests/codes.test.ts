import { describe, expect, it } from 'vitest';
import { readCode, ROOM_LENGTH, SECRET_WORDS } from '../src/game/codes';

describe('readCode', () => {
  it('opens a stage, survival and everything', () => {
    expect(readCode('bricks')).toEqual({ kind: 'stage', stage: 'winter' });
    expect(readCode(' noodle ')).toEqual({ kind: 'survival' });
    expect(readCode('Last Bowl')).toEqual({ kind: 'unlock-all' });
  });

  it('reads a room code and forgives case and spacing', () => {
    expect(readCode('ab cd')).toEqual({ kind: 'room', room: 'ABCD' });
  });

  it('rejects anything else, including names built into objects', () => {
    for (const bad of ['', 'ABC', 'LOIL', 'constructor', '1234']) expect(readCode(bad).kind).toBe('unknown');
  });

  it('keeps secret words clear of room codes', () => {
    for (const word of Object.keys(SECRET_WORDS)) expect(word.length).toBeGreaterThan(ROOM_LENGTH);
  });
});
