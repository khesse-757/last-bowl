import { Container, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { Room } from '../sim/rooms';
import type { Light } from './pipeline';
import { loadNearest } from './sheet';
import { WORLD } from './view';
import fall from '../assets/scene/fall.json';

export const BACKDROP_WIDTH = 960;

const files = import.meta.glob<string>('../assets/scene/*.png', { eager: true, query: '?url', import: 'default' });
const file = (name: string): string => files[`../assets/scene/${name}.png`] as string;

interface Layer {
  art: string;
  /** How far it moves with the camera. */
  speed: number;
  /** Pushes far things back, so the lane stays king. */
  tint?: number;
}
interface Place {
  layers: readonly Layer[];
  /** Nothing, where a scene paints its own. */
  ground?: string;
  groundY: number;
  front?: Layer;
  lights: readonly (Omit<Light, 'color'> & { speed: number; color: readonly [number, number, number]; flicker?: boolean })[];
  leaves: number;
}

const LAMP = [1, 0.66, 0.28] as const;
const LANTERN = [1, 0.5, 0.3] as const;
const WINDOW = [1, 0.56, 0.2] as const;
const COTTAGES = 0.72;

const PLACES: Record<string, Place> = {
  plain: { layers: [{ art: 'fall-sky', speed: 0.04 }], groundY: 0, lights: [], leaves: 0 },
  street: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.14, tint: 0xf0e4ff },
      { art: 'fall-grove', speed: 0.32, tint: 0xdccdf0 },
      { art: 'fall-cottages', speed: COTTAGES, tint: 0xd2c6ea },
      { art: 'fall-lane', speed: 1 },
    ],
    ground: 'fall-ground',
    groundY: fall.groundY,
    front: { art: 'fall-front', speed: 1.4 },
    lights: [
      ...fall.lamps.map((l) => ({ ...l, radius: 142, power: 0.62, color: LAMP, speed: 1, flicker: true })),
      ...fall.windows
        .filter((w) => w.kind === 'window')
        .map((w) => ({ x: w.x, y: w.y, radius: 46, power: 0.42, color: WINDOW, speed: COTTAGES })),
    ],
    leaves: 44,
  },
  kitchen: {
    layers: [
      { art: 'kitchen-wall', speed: 0.7, tint: 0xd8cdec },
      { art: 'kitchen-lane', speed: 1 },
    ],
    ground: 'kitchen-ground',
    groundY: 270,
    lights: [90, 290, 490, 690, 890].map((x) => ({ x, y: 72, radius: 120, power: 0.6, color: LANTERN, speed: 0.7 })),
    leaves: 0,
  },
  rooftop: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.12, tint: 0xf0e4ff },
      { art: 'rooftop-town', speed: 0.4, tint: 0xdccdf0 },
      { art: 'rooftop-lane', speed: 1 },
    ],
    ground: 'rooftop-ground',
    groundY: 270,
    lights: [60, 400, 706, 900].map((x) => ({ x, y: 168, radius: 96, power: 0.5, color: LAMP, speed: 1 })),
    leaves: 16,
  },
};

/** The scenery of one room: sliding layers, extra ground for phones, lamps. */
export class Backdrop {
  /** Everything behind the heroes. */
  readonly back = new Container();
  /** Everything in front of them. */
  readonly front = new Container();
  private readonly sliding: { sprite: TilingSprite; speed: number }[] = [];

  private constructor(private readonly place: Place) {}

  static async load(name: Room['name'] | 'plain'): Promise<Backdrop> {
    const place = PLACES[name] ?? (PLACES.street as Place);
    const b = new Backdrop(place);
    const add = async (to: Container, { art, speed, tint }: Layer, y = 0, rows = 1) => {
      const texture = await loadNearest(file(art));
      const sprite = new TilingSprite({ texture, width: WORLD.widest, height: texture.height * rows });
      sprite.y = y;
      sprite.tint = tint ?? 0xffffff;
      b.sliding.push({ sprite, speed });
      return () => to.addChild(sprite);
    };
    const jobs = place.layers.map((l) => add(b.back, l));
    // twice, because short screens raise the lane higher than one strip is deep
    if (place.ground) jobs.push(add(b.back, { art: place.ground, speed: 1 }, place.groundY, 2));
    if (place.front) jobs.push(add(b.front, place.front));
    for (const show of await Promise.all(jobs)) show();
    return b;
  }

  get leaves(): number {
    return this.place.leaves;
  }

  /** `lift` raises the lane on phones, to make room for thumbs. The front layer stays at the edge of the screen. */
  scroll(camera: number, lift: number): void {
    for (const { sprite, speed } of this.sliding) sprite.tilePosition.x = -Math.round(camera * speed);
    this.back.y = -lift;
  }

  /** The lamps and windows on screen, biggest first, then nearest the middle. */
  lights(camera: number, lift: number, width: number, time: number, steady: boolean): Light[] {
    const out: Light[] = [];
    this.place.lights.forEach(({ speed, flicker, ...l }, i) => {
      const at = l.x - Math.round(camera * speed);
      const x = ((((at + 160) % BACKDROP_WIDTH) + BACKDROP_WIDTH) % BACKDROP_WIDTH) - 160;
      if (x < -l.radius || x > width + l.radius) return;
      const dim = flicker && !steady && Math.sin(time * 9 + i * 5) > 0.985 ? 0.75 : 1;
      out.push({ ...l, x, y: l.y - lift, power: l.power * dim });
    });
    return out.sort((a, b) => b.radius - a.radius || Math.abs(a.x - width / 2) - Math.abs(b.x - width / 2));
  }
}

/** Little 5 by 5 pictures: leaves in three colors, then flies. */
export async function loadBits(): Promise<Texture[]> {
  const { source } = await loadNearest(file('fall-bits'));
  return Array.from({ length: 16 }, (_, i) => new Texture({ source, frame: new Rectangle((i % 4) * 5, Math.floor(i / 4) * 5, 5, 5) }));
}

export function bitSprite(texture: Texture): Sprite {
  const s = new Sprite(texture);
  s.anchor.set(0.5);
  return s;
}
