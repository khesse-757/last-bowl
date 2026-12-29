import { Assets, Container, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import bitsUrl from '../assets/scene/fall-bits.png';
import cottagesUrl from '../assets/scene/fall-cottages.png';
import frontUrl from '../assets/scene/fall-front.png';
import groveUrl from '../assets/scene/fall-grove.png';
import hillsUrl from '../assets/scene/fall-hills.png';
import laneUrl from '../assets/scene/fall-lane.png';
import skyUrl from '../assets/scene/fall-sky.png';
import places from '../assets/scene/fall.json';
import type { Light } from './pipeline';
import { WORLD } from './view';

export const STREET_WIDTH = 960;

/** The shader sees the camera wrapped here to keep float precision. It must be a whole number of streets, or fog holes jump. */
export const CAMERA_WRAP = STREET_WIDTH * 80;

/** Back to front. Speed is how far a layer moves with the camera. Tint pushes far things back so the lane stays king. */
const LAYERS = [
  { url: skyUrl, speed: 0.04, tint: 0xffffff },
  { url: hillsUrl, speed: 0.14, tint: 0xf0e4ff },
  { url: groveUrl, speed: 0.32, tint: 0xdccdf0 },
  { url: cottagesUrl, speed: 0.72, tint: 0xd2c6ea },
  { url: laneUrl, speed: 1, tint: 0xffffff },
  { url: frontUrl, speed: 1.4, tint: 0xffffff },
] as const;
const COTTAGES = LAYERS[3].speed;

const LAMP = [1, 0.66, 0.28] as const;
const WINDOW = [1, 0.56, 0.2] as const;

export async function loadNearest(url: string): Promise<Texture> {
  const t = await Assets.load<Texture>(url);
  t.source.scaleMode = 'nearest';
  return t;
}

export class Street {
  /** Everything behind the heroes. */
  readonly back = new Container();
  /** Everything in front of them. */
  readonly front = new Container();
  private readonly layers: { sprite: TilingSprite; speed: number }[] = [];

  private constructor(readonly bits: Texture[]) {}

  static async load(): Promise<Street> {
    const [bits, ...art] = await Promise.all([loadNearest(bitsUrl), ...LAYERS.map((l) => loadNearest(l.url))]);
    const cells = Array.from(
      { length: 16 },
      (_, i) => new Texture({ source: (bits as Texture).source, frame: new Rectangle((i % 4) * 5, Math.floor(i / 4) * 5, 5, 5) }),
    );
    const street = new Street(cells);
    LAYERS.forEach((layer, i) => {
      const sprite = new TilingSprite({ texture: art[i], width: WORLD.maxWidth, height: WORLD.height });
      sprite.tint = layer.tint;
      street.layers.push({ sprite, speed: layer.speed });
      (i === LAYERS.length - 1 ? street.front : street.back).addChild(sprite);
    });
    return street;
  }

  scroll(camera: number): void {
    for (const { sprite, speed } of this.layers) sprite.tilePosition.x = -Math.round(camera * speed);
  }

  /** The lamps and windows on screen, nearest the middle first. */
  lights(camera: number, width: number, time: number): Light[] {
    const out: Light[] = [];
    const place = (x: number, speed: number, light: Omit<Light, 'x'>) => {
      const at = x - Math.round(camera * speed);
      const sx = ((((at + 160) % STREET_WIDTH) + STREET_WIDTH) % STREET_WIDTH) - 160;
      if (sx > -light.radius && sx < width + light.radius) out.push({ x: sx, ...light });
    };
    places.lamps.forEach((l, i) => {
      const flicker = Math.sin(time * 9 + i * 5) > 0.985 ? 0.75 : 1;
      place(l.x, 1, { y: l.y, radius: 142, power: 0.62 * flicker, color: LAMP });
    });
    for (const w of places.windows) {
      if (w.kind === 'window') place(w.x, COTTAGES, { y: w.y, radius: 46, power: 0.42, color: WINDOW });
    }
    return out.sort((a, b) => b.radius - a.radius || Math.abs(a.x - width / 2) - Math.abs(b.x - width / 2));
  }
}

export function bitSprite(texture: Texture): Sprite {
  const s = new Sprite(texture);
  s.anchor.set(0.5);
  return s;
}
