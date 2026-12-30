/** What each person at this screen plays with. The keyboard and the touch buttons always belong to the first. */
export interface Held {
  /** Which gamepad, or -1. */
  pad: number;
  keys: boolean;
}

/**
 * With a gamepad for everyone, the first one joins the keyboard. With one short, the first person keeps the keyboard
 * and the gamepads go to the others. Nobody ever has to set this up.
 */
export function shareOut(people: number, pads: number): Held[] {
  const spare = pads >= people ? 0 : 1;
  return Array.from({ length: people }, (_, i) => {
    const pad = i - spare;
    return { pad: pad >= 0 && pad < pads ? pad : -1, keys: i === 0 };
  });
}

/** Everyone has something in their hands. */
export const everyoneCanPlay = (people: number, pads: number): boolean => shareOut(people, pads).every((h) => h.keys || h.pad >= 0);
