/**
 * One box takes both kinds of code. Room codes are always four letters, so every
 * secret word is longer than that and the two can never collide.
 */
export type StageId = 'spring' | 'summer' | 'fall' | 'winter';

export type CodeResult =
  { kind: 'stage'; stage: StageId } | { kind: 'survival' } | { kind: 'unlock-all' } | { kind: 'room'; room: string } | { kind: 'unknown' };

/** Letters only, without I, L and O, which are easy to misread. */
export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export const ROOM_LENGTH = 4;

export const SECRET_WORDS: Readonly<Record<string, CodeResult>> = {
  CLUTCH: { kind: 'stage', stage: 'spring' },
  KATSU: { kind: 'stage', stage: 'summer' },
  FRIDGE: { kind: 'stage', stage: 'fall' },
  BRICKS: { kind: 'stage', stage: 'winter' },
  NOODLE: { kind: 'survival' },
  LASTBOWL: { kind: 'unlock-all' },
};

export function readCode(input: string): CodeResult {
  const code = input.toUpperCase().replace(/[^A-Z]/g, '');
  const secret = Object.hasOwn(SECRET_WORDS, code) ? SECRET_WORDS[code] : undefined;
  if (secret) return secret;
  if (code.length === ROOM_LENGTH && [...code].every((c) => ROOM_ALPHABET.includes(c))) {
    return { kind: 'room', room: code };
  }
  return { kind: 'unknown' };
}
