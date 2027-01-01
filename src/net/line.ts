/** Between two devices. `fast` may lose things and mix them up, `sure` never does. */
export interface Line {
  fast: (bytes: Uint8Array) => void;
  sure: (text: string) => void;
  onFast: (bytes: Uint8Array) => void;
  onSure: (text: string) => void;
  onGone: () => void;
  readonly open: boolean;
  close: () => void;
}

export interface Weather {
  /** One way, in milliseconds. */
  delay: number;
  jitter: number;
  /** 0 to 1. */
  loss: number;
}
export const CALM: Weather = { delay: 0, jitter: 0, loss: 0 };
/** What everything here has to live with. */
export const ROUGH: Weather = { delay: 150, jitter: 40, loss: 0.05 };
