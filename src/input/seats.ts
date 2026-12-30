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

/**
 * Who holds which gamepad during a run. Dealt out once at the start, so plugging in or losing one never swaps two people.
 * A new gamepad goes to whoever lost theirs, or else to the first person.
 */
export class Hands {
  /** Gamepad number per person, or -1. */
  readonly pads: number[] = [-1];
  private present: readonly number[] = [];

  deal(people: number, present: readonly number[]): void {
    this.present = present;
    this.pads.splice(0, this.pads.length, ...shareOut(people, present.length).map((h) => present[h.pad] ?? -1));
  }

  update(present: readonly number[]): void {
    this.present = present;
    for (const pad of present) {
      if (this.pads.includes(pad)) continue;
      const [lost] = this.lost();
      const to = lost ?? this.pads.indexOf(-1);
      if (to >= 0) this.pads[to] = pad;
    }
  }

  /** People whose gamepad is gone. */
  lost(): number[] {
    return this.pads.flatMap((pad, i) => (pad >= 0 && !this.present.includes(pad) ? [i] : []));
  }
}
