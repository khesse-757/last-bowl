import { BTN } from '../sim/input';

const KEYS: Record<string, number> = {
  KeyA: BTN.left, ArrowLeft: BTN.left, KeyD: BTN.right, ArrowRight: BTN.right, KeyW: BTN.up, ArrowUp: BTN.up, KeyS: BTN.down, ArrowDown: BTN.down,
  KeyJ: BTN.attack, KeyZ: BTN.attack, Space: BTN.jump, KeyK: BTN.special, KeyX: BTN.special, KeyE: BTN.emote,
}; // prettier-ignore

/** Keeps the set of held keys. Presses shorter than one step still count once. */
export class Keyboard {
  enabled = false;
  private held = new Set<string>();
  private tapped = 0;

  constructor(private readonly pause: () => void) {
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) this.pause();
        return;
      }
      const bit = KEYS[e.code];
      if (!bit || !this.enabled || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (!e.repeat) this.tapped |= bit;
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
  }

  clear(): void {
    this.held.clear();
    this.tapped = 0;
  }

  read(): number {
    let bits = this.tapped;
    this.tapped = 0;
    for (const code of this.held) bits |= KEYS[code] ?? 0;
    return bits;
  }
}
