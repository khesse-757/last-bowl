import { Rectangle, Sprite, Texture } from 'pixi.js';
import book from '../assets/heroes/heroes.json';
import { loadNearest } from './street';

export type HeroSheet = keyof typeof book;
export type Clip = 'idle' | 'run' | 'swing';

interface Sheet {
  w: number;
  h: number;
  cols: number;
  footX: number;
  footY: number;
  clips: Partial<Record<Clip, { start: number; holds: number[] }>>;
}

const files = import.meta.glob<string>('../assets/heroes/*.png', { eager: true, query: '?url', import: 'default' });
const DRAWINGS_PER_SECOND = 12;

/** One hero: a color sprite for the scene and a matching normal sprite for the lights. */
export class Hero {
  readonly color = new Sprite();
  readonly normal = new Sprite();
  clip: Clip = 'idle';
  private ticks = 0;
  private drawing = -1;

  private constructor(
    private readonly sheet: Sheet,
    private readonly frames: [Texture[], Texture[]],
  ) {}

  static async load(name: HeroSheet): Promise<Hero> {
    const sheet = book[name] as Sheet;
    const count = Object.values(sheet.clips).reduce((n, c) => n + c.holds.length, 0);
    const cut = async (suffix: string) => {
      const { source } = await loadNearest(files[`../assets/heroes/${name}${suffix}.png`] as string);
      return Array.from({ length: count }, (_, i) => {
        const at = new Rectangle((i % sheet.cols) * sheet.w, Math.floor(i / sheet.cols) * sheet.h, sheet.w, sheet.h);
        return new Texture({ source, frame: at });
      });
    };
    return new Hero(sheet, [await cut(''), await cut('-n')]);
  }

  play(clip: Clip): void {
    this.clip = this.sheet.clips[clip] ? clip : 'idle';
    this.ticks = 0;
    this.drawing = -1;
  }

  set visible(on: boolean) {
    this.color.visible = on;
    this.normal.visible = on;
  }

  /** Moves on by some seconds. Returns the drawing number when a new drawing starts, or -1. */
  advance(seconds: number): number {
    const clip = this.sheet.clips[this.clip];
    if (!clip) return -1;
    const total = clip.holds.reduce((a, b) => a + b, 0);
    this.ticks = (this.ticks + seconds * DRAWINGS_PER_SECOND) % total;
    let left = this.ticks;
    let index = 0;
    while (index < clip.holds.length - 1 && left >= (clip.holds[index] ?? 1)) left -= clip.holds[index++] ?? 1;
    const fresh = index !== this.drawing;
    this.drawing = index;
    this.color.texture = this.frames[0][clip.start + index] as Texture;
    this.normal.texture = this.frames[1][clip.start + index] as Texture;
    return fresh ? index : -1;
  }

  place(x: number, y: number): void {
    const at = [Math.round(x) - this.sheet.footX, Math.round(y) - this.sheet.footY] as const;
    this.color.position.set(...at);
    this.normal.position.set(...at);
  }
}
