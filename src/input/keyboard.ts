import { BTN } from '../sim/input';
import { layoutOf } from './layouts';

/**
 * Held keys as buttons. The up key does two jobs: it jumps, or aims up if Shoot was already down when it was pressed.
 * It keeps the job it started with until it is let go, so a jump is never cut short and an aim never turns into a jump.
 */
export class KeyState {
  private readonly held = new Set<string>();
  private tapped = 0;
  private aiming = false;
  /** A second jump key went down while the first was held: let go for one step, so it counts as a new press. */
  private again = false;
  layout = 0;

  /** Returns true if the key belongs to the game. */
  down(code: string, repeat = false): boolean {
    const { keys, up } = layoutOf(this.layout);
    if (code !== up && !keys[code]) return false;
    if (repeat || this.held.has(code)) return true;
    if (code === up) this.aiming = this.shooting;
    if (this.bitsOf(code) === BTN.jump && this.jumpKeys) this.again = true;
    this.held.add(code);
    this.tapped |= this.bitsOf(code);
    return true;
  }

  up(code: string): void {
    this.held.delete(code);
  }

  clear(): void {
    this.held.clear();
    this.tapped = 0;
    this.again = false;
  }

  /** Presses shorter than one step still count once. */
  read(): number {
    let bits = this.tapped;
    this.tapped = 0;
    for (const code of this.held) bits |= this.bitsOf(code);
    // the up key held under another jump key means "and upward", which steers INK's dash
    if (this.held.has(layoutOf(this.layout).up) && !this.aiming && this.jumpKeys > 1 && !this.shooting) bits |= BTN.up;
    if (this.again) {
      this.again = false;
      this.tapped |= bits & BTN.jump;
      bits &= ~BTN.jump;
    }
    return bits;
  }

  private get jumpKeys(): number {
    return [...this.held].filter((c) => this.bitsOf(c) === BTN.jump).length;
  }

  private get shooting(): boolean {
    const { keys } = layoutOf(this.layout);
    return [...this.held].some((c) => keys[c] === BTN.shoot);
  }

  private bitsOf(code: string): number {
    const { keys, up } = layoutOf(this.layout);
    if (code !== up) return keys[code] ?? 0;
    return this.aiming ? BTN.up : BTN.jump;
  }
}

/** Listens to the page and feeds a KeyState. */
export class Keyboard extends KeyState {
  enabled = false;

  constructor(pause: () => void) {
    super();
    addEventListener('keydown', (e) => {
      // Space and Enter belong to the button somebody walked to
      const own = (e.code === 'Space' || e.code === 'Enter') && (e.target as Element | null)?.matches?.('.screen button:focus-visible');
      if (own) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) pause();
      } else if (this.enabled && !e.metaKey && !e.ctrlKey && this.down(e.code, e.repeat)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.up(e.code));
    addEventListener('blur', () => this.clear());
  }
}
