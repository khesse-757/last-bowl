const STEP_MS = 1000 / 60;

export interface LoopParts {
  step: () => void;
  draw: () => void;
  /** Called with the length of every normal frame, for the quality meter. */
  frame: (ms: number) => void;
}

/** Fixed 60 steps a second on any screen. A slow frame catches up by at most five steps, so a stall never snowballs. */
export function runLoop({ step, draw, frame }: LoopParts): void {
  let last = 0;
  let owed = 0;
  const tick = (now: number) => {
    const ms = now - last;
    last = now;
    if (ms < 250) frame(ms);
    owed = Math.min(owed + ms, STEP_MS * 5);
    while (owed >= STEP_MS - 0.5) {
      owed = Math.max(0, owed - STEP_MS);
      step();
    }
    draw();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
