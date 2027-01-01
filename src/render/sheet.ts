import { Assets, Container, Rectangle, Sprite, Texture } from 'pixi.js';
import heroBook from '../assets/heroes/book.json';
import thingBook from '../assets/things/book.json';
import type { SheetInfo } from './clips';

const files = import.meta.glob<string>('../assets/{heroes,things}/*.png', { eager: true, query: '?url', import: 'default' });
const books: Record<string, Record<string, SheetInfo>> = { heroes: heroBook, things: thingBook };

export async function loadNearest(url: string): Promise<Texture> {
  // one picture lost on shaky Wi-Fi must not stop the whole game
  const t = await Assets.load<Texture>(url, { strategy: 'retry', retryCount: 4, retryDelay: 300 });
  t.source.scaleMode = 'nearest';
  return t;
}

/** How long a piece of scenery may keep everybody waiting, in ms. */
const PATIENCE = 6000;

/** Scenery is nice to have. If a picture is lost or never comes, the game goes on without it: Go always goes. */
export async function scenery(url: string, patience = PATIENCE, load = loadNearest): Promise<Texture | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), patience)));
  const t = await Promise.race([load(url).catch(() => null), late]);
  clearTimeout(timer);
  if (!t) console.warn('No picture:', url);
  return t;
}

/** A sprite sheet: color drawings and a matching set that tells the lights which way each pixel faces. */
export class Sheet {
  private constructor(
    readonly info: SheetInfo,
    readonly color: Texture[],
    readonly normal: Texture[],
  ) {}

  private white: Texture[] | null = null;
  /** The same drawings in plain white, for a colored rim around them. Painted the first time somebody needs one. */
  get shape(): Texture[] {
    return (this.white ??= shapes(this.color));
  }

  static async load(folder: 'heroes' | 'things', name: string): Promise<Sheet> {
    const info = books[folder]?.[name];
    if (!info) throw new Error(`No sheet called ${name}`);
    const count = 1 + Math.max(...Object.values(info.clips).flatMap((c) => c.frames));
    const cut = async (suffix: string) => {
      const { source } = await loadNearest(files[`../assets/${folder}/${name}${suffix}.png`] as string);
      return Array.from({ length: count }, (_, i) => {
        const frame = new Rectangle((i % info.cols) * info.w, Math.floor(i / info.cols) * info.h, info.w, info.h);
        return new Texture({ source, frame });
      });
    };
    const [color, normal] = await Promise.all([cut(''), cut('-n')]);
    return new Sheet(info, color, normal);
  }

  /**
   * Fills `into` with what the first screen shows, and then, while somebody reads the menu, with everything else.
   * Every boss of the game used to come before the first picture.
   */
  static async loadFirst(into: Record<string, Sheet>): Promise<{ rest: () => Promise<void> }> {
    const all = Object.entries(books).flatMap(([folder, book]) =>
      Object.keys(book).map((name) => ({ folder: folder as 'heroes' | 'things', name })),
    );
    const load = async ({ folder, name }: (typeof all)[number]) => void (into[name] = await Sheet.load(folder, name));
    await Promise.all(all.filter((s) => FIRST.includes(s.name)).map(load));
    return {
      rest: async () => {
        for (let tries = 0; tries < 3; tries++) await Promise.allSettled(all.filter((s) => !into[s.name]).map(load));
        const lost = all.filter((s) => !into[s.name]);
        if (lost.length) console.warn('No pictures:', lost.map((s) => s.name).join());
      },
    };
  }
}

/** What the first screen and the title need. `tests/loading.test.ts` keeps this honest. */
export const FIRST: readonly string[] = ['jarl', 'spider', 'ink', 'coach', 'fx', 'aim', 'noodles', 'table', 'stinkface'];

/** Paints a sheet white wherever it has a pixel. */
function shapes(color: readonly Texture[]): Texture[] {
  const from = color[0]?.source;
  if (!from) return [];
  const c = document.createElement('canvas');
  [c.width, c.height] = [from.pixelWidth, from.pixelHeight];
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.drawImage(from.resource as CanvasImageSource, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  const { source } = Texture.from(c);
  source.scaleMode = 'nearest';
  return color.map((t) => new Texture({ source, frame: t.frame }));
}

export interface Look {
  sheet: Sheet;
  frame: number;
  x: number;
  y: number;
  /** -1 mirrors the drawing. */
  face?: number;
  /** Solid white, for the moment of a hit. */
  flash?: boolean;
  /** A boss that was hit turns to silver instead: 1 a little, 2 bright. */
  silver?: number;
  alpha?: number;
  tint?: number;
  /** Two pixels of this color all around it. */
  rim?: number;
}

/** Anything a cast can be drawn on: the stage of the game, or a small picture in a menu. */
export interface Easel {
  /** Turns whatever is drawn from now on around this spot of the screen. */
  turn?: { by: number; x: number; y: number };
  draw(look: Look, solid?: boolean): void;
}

const SILVER = [0xffffff, 0x080808, 0x141414];

/** Hands out sprites each frame in drawing order, and hides the ones nobody asked for. */
export class Stage implements Easel {
  readonly color = new Container();
  readonly normal = new Container();
  private readonly pairs: [Sprite, Sprite][] = [];
  private used = 0;
  turn = { by: 0, x: 0, y: 0 };

  begin(): void {
    this.used = 0;
    this.turn.by = 0;
  }

  /** `solid` things show in front of gas and catch the light. */
  draw(look: Look, solid = true): void {
    if (look.rim !== undefined && look.sheet.shape.length) {
      const { rim, ...plain } = look;
      const shape = { ...plain, sheet: { ...look.sheet, color: look.sheet.shape } as Sheet, tint: rim, flash: false };
      for (const [dx, dy] of [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ] as const)
        // prettier-ignore
        this.draw({ ...shape, rim: undefined, x: look.x + dx, y: look.y + dy }, false);
    }
    let pair = this.pairs[this.used];
    if (!pair) {
      pair = [new Sprite(), new Sprite()];
      this.pairs.push(pair);
      this.color.addChild(pair[0]);
      this.normal.addChild(pair[1]);
    }
    this.used++;
    const { info } = look.sheet;
    const left = look.face === -1;
    const x = Math.round(look.x) + (left ? info.footX + 1 : -info.footX);
    const y = Math.round(look.y) - info.footY;
    const { by } = this.turn;
    const [cos, sin, ox, oy] = [Math.cos(by), Math.sin(by), x - this.turn.x, y - this.turn.y];
    pair.forEach((s, i) => {
      s.visible = i === 0 || solid;
      s.texture = (i ? look.sheet.normal : look.sheet.color)[look.frame] ?? Texture.EMPTY;
      if (by) s.position.set(this.turn.x + ox * cos - oy * sin, this.turn.y + ox * sin + oy * cos);
      else s.position.set(x, y);
      s.rotation = by;
      s.scale.x = left ? -1 : 1;
      s.alpha = i ? 1 : (look.alpha ?? 1);
      // the shader reads a black normal as "draw this pixel white", and a nearly black one as silver
      s.tint = i ? (look.flash ? 0x000000 : (SILVER[look.silver ?? 0] ?? 0xffffff)) : (look.tint ?? 0xffffff);
    });
  }

  end(): void {
    for (let i = this.used; i < this.pairs.length; i++) for (const s of this.pairs[i] ?? []) s.visible = false;
  }
}
