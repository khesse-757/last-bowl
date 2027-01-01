/** Buttons should reach the host this many steps before he needs them. */
const SPARE = 2;
/** Reports to listen to before changing anything. */
const LISTENS = 16;

/** How far a device runs ahead of the host: just enough, and it follows the network. */
export class Pace {
  /** Steps ahead of the last snapshot at the start, before anything is known. Rather too many: coming back is easy. */
  lead = 30;
  /** How many steps too early the last buttons were at the host. Below zero they were too late. */
  early = 0;
  private heard: number[] = [];
  private owed = 0;
  private wait = 0;

  hear(early: number): void {
    this.early = early;
    if (this.wait > 0) this.wait--;
    else this.heard.push(early);
  }

  /** How many steps to do now: one, and now and then none or a few. */
  steps(): number {
    const least = Math.min(...this.heard);
    // too late is bad, so it is mended at once. Too early only costs a little, so that takes its time
    if (this.heard.length >= 4 && least < SPARE - 1) this.change(SPARE + 1 - least);
    else if (this.heard.length >= LISTENS) {
      if (least > SPARE + 2) this.change(SPARE + 1 - least);
      else this.heard = this.heard.slice(-LISTENS + 1);
    }
    if (this.owed > 0) {
      const more = Math.min(3, this.owed);
      this.owed -= more;
      return 1 + more;
    }
    if (this.owed < 0) {
      this.owed++;
      return 0;
    }
    return 1;
  }

  private change(by: number): void {
    this.owed = Math.max(-40, Math.min(60, by));
    this.heard = [];
    // until the host has felt it
    this.wait = 14;
  }
}
