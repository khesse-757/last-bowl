import { Container, Graphics, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { Room } from '../sim/rooms';
import type { Light } from './pipeline';
import { loadNearest, scenery } from './sheet';
import { WORLD } from './view';
import fall from '../assets/scene/fall.json';

export const BACKDROP_WIDTH = 960;

const files = import.meta.glob<string>('../assets/scene/*.png', { eager: true, query: '?url', import: 'default' });
const file = (name: string): string => files[`../assets/scene/${name}.png`] as string;

interface Layer {
  art: string;
  /** How far it moves with the camera. */
  speed: number;
  /** On the highway: city, tunnel or bridge. Everything else is everywhere. */
  leg?: number;
  /** Pushes far things back, so the lane stays king. */
  tint?: number;
}
interface Place {
  layers: readonly Layer[];
  /** Nothing, where a scene paints its own. */
  ground?: string;
  groundY: number;
  front?: Layer;
  lights: readonly (Omit<Light, 'color'> & { speed: number; color: readonly [number, number, number]; flicker?: boolean; leg?: number })[];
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
  // one shop, and everybody else behind a fence
  menu: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.14, tint: 0xf0e4ff },
      { art: 'fall-grove', speed: 0.32, tint: 0xdccdf0 },
      { art: 'fall-cottages', speed: 0.72, tint: 0xc4b8e4 },
      { art: 'menu-lane', speed: 1 },
    ],
    ground: 'fall-ground',
    groundY: fall.groundY,
    lights: [
      { x: 565, y: 172, radius: 96, power: 0.5, color: WINDOW, speed: 1 },
      { x: 646, y: 184, radius: 84, power: 0.5, color: WINDOW, speed: 1 },
      { x: 503, y: 132, radius: 60, power: 0.5, color: LANTERN, speed: 1, flicker: true },
      { x: 697, y: 132, radius: 60, power: 0.5, color: LANTERN, speed: 1, flicker: true },
      { x: 826, y: 112, radius: 120, power: 0.5, color: LAMP, speed: 1 },
    ],
    leaves: 26,
  },
  // one long picture, because every house has something else in it
  oldtown: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.14, tint: 0xf0e4ff },
      { art: 'fall-grove', speed: 0.32, tint: 0xdccdf0 },
      { art: 'fall-cottages', speed: COTTAGES, tint: 0xd2c6ea },
      { art: 'block-lane', speed: 1, tint: 0xe4d8f4 },
    ],
    ground: 'fall-ground',
    groundY: fall.groundY,
    lights: [],
    leaves: 20,
  },
  roofs: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.12, tint: 0xf0e4ff },
      { art: 'rooftop-town', speed: 0.4, tint: 0xdccdf0 },
      { art: 'roofs-lane', speed: 1 },
    ],
    ground: 'rooftop-ground',
    groundY: 270,
    lights: [60, 400, 706, 900].map((x) => ({ x, y: 168, radius: 96, power: 0.5, color: LAMP, speed: 1 })),
    leaves: 16,
  },
  // the same town with nothing to stand on: the roofs of Rooftop Rush come and go
  skyline: {
    layers: [
      { art: 'fall-sky', speed: 0.04 },
      { art: 'fall-hills', speed: 0.12, tint: 0xf0e4ff },
      { art: 'rooftop-town', speed: 0.4, tint: 0xdccdf0 },
    ],
    ground: 'rooftop-ground',
    groundY: 270,
    lights: [],
    leaves: 16,
  },
  finale: {
    layers: [
      { art: 'night-sky', speed: 0.02 },
      { art: 'fall-hills', speed: 0.1, tint: 0xb8a8e0 },
      { art: 'finale-lane', speed: 1, tint: 0xe4d8f4 },
    ],
    ground: 'fall-ground',
    groundY: fall.groundY,
    lights: [],
    leaves: 14,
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
  // the city slides off behind the tunnel mouth, and the sea comes in behind the next one
  highway: {
    layers: [
      { art: 'night-sky', speed: 0.01 },
      { art: 'city-far', speed: 0.12, tint: 0xd8ccf0, leg: 0 },
      { art: 'city-near', speed: 0.42, tint: 0xb8aade, leg: 0 },
      { art: 'tunnel', speed: 1, tint: 0xc8b8d8, leg: 1 },
      { art: 'sea', speed: 0.03, tint: 0xe4d8f8, leg: 2 },
      { art: 'bridge', speed: 0.8, tint: 0xccb8dc, leg: 2 },
    ],
    ground: 'road',
    groundY: 233,
    lights: [
      ...[60, 220, 380, 540, 700, 860].map((x) => ({ x, y: 206, radius: 64, power: 0.4, color: WINDOW, speed: 0.42, leg: 0 })),
      ...[97, 257, 417, 577, 737, 897].map((x) => ({ x, y: 72, radius: 112, power: 0.6, color: LAMP, speed: 1, leg: 1 })),
      ...[132, 372, 612, 852].map((x) => ({ x, y: 190, radius: 84, power: 0.45, color: LANTERN, speed: 0.8, leg: 2 })),
    ],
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
  /** Between the hills and the houses. */
  readonly behind = new Container();
  /** Everything in front of them. */
  readonly front = new Container();
  private readonly sliding: { sprite: TilingSprite; speed: number; leg?: number }[] = [];
  /** Which place is where, on the highway. `x` is where one ends and the next begins, on screen. */
  private legs = { now: 0, next: 0, x: 1e6 };

  private readonly distantThings: { sprite: Sprite; x: number; speed: number }[] = [];

  private constructor(private readonly place: Place) {}

  /** `scene` adds what is far away: the sign of the shop behind the crew, and where the Stink lives in front of it. */
  static async load(name: Room['name'] | NonNullable<Room['place']>, scene = 0): Promise<Backdrop> {
    const place = PLACES[name] ?? (PLACES.street as Place);
    const b = new Backdrop(place);
    const add = async (to: Container, { art, speed, tint, leg }: Layer, y = 0, rows = 1) => {
      const texture = await scenery(file(art));
      if (!texture) return () => undefined;
      const sprite = new TilingSprite({ texture, width: WORLD.widest, height: texture.height * rows });
      sprite.y = y;
      sprite.tint = tint ?? 0xffffff;
      b.sliding.push({ sprite, speed, leg });
      return () => to.addChild(sprite);
    };
    const jobs = place.layers.map((l) => add(b.back, l));
    // twice, because short screens raise the lane higher than one strip is deep
    if (place.ground) jobs.push(add(b.back, { art: place.ground, speed: 1 }, place.groundY, 2));
    if (place.front) jobs.push(add(b.front, place.front));
    const far =
      // the bridge has a lighthouse of its own
      scene > 3 && scene < 9 && scene !== 5
        ? await Promise.all([
            b.distant(`far-sign${scene - 4}`, 214 - scene * 6, 140, 0.05),
            b.distant('far-fort', 296 + scene * 8, 168, 0.13),
          ])
        : [];
    const shows = await Promise.all(jobs);
    // behind the town, in front of the hills
    shows.forEach((show, i) => {
      show();
      if (i === 1) for (const s of far) b.back.addChild(s);
      if (i !== 1) return;
      // never over the street itself
      const above = new Graphics().rect(0, -60, WORLD.widest, 262).fill(0xffffff);
      b.behind.mask = above;
      b.back.addChild(b.behind, above);
    });
    return b;
  }

  private async distant(art: string, x: number, foot: number, speed: number): Promise<Sprite> {
    const s = new Sprite((await scenery(file(art))) ?? Texture.EMPTY);
    s.y = foot - s.height;
    this.distantThings.push({ sprite: s, x, speed });
    return s;
  }

  get leaves(): number {
    return this.place.leaves;
  }

  /** `lift` raises the lane on phones, to make room for thumbs. The front layer stays at the edge of the screen. */
  scroll(camera: number, lift: number, eye = camera, legs = this.legs): void {
    this.legs = legs;
    for (const { sprite, x, speed } of this.distantThings) sprite.x = Math.round(x - eye * speed);
    const edge = Math.round(Math.max(0, Math.min(WORLD.widest, legs.x)));
    for (const { sprite, speed, leg } of this.sliding) {
      const at = -Math.round(camera * speed);
      sprite.tilePosition.x = at;
      if (leg === undefined) continue;
      // one side of the gate, or the other, or not here at all
      const from = leg === legs.now ? 0 : edge;
      const to = leg === legs.now ? edge : leg === legs.next ? WORLD.widest : edge;
      sprite.visible = to > from;
      sprite.x = from;
      sprite.width = Math.max(1, to - from);
      sprite.tilePosition.x = at - from;
    }
    this.back.y = -lift;
  }

  /** The lamps and windows on screen, biggest first, then nearest the middle. */
  lights(camera: number, lift: number, width: number, time: number, steady: boolean): Light[] {
    const out: Light[] = [];
    this.place.lights.forEach(({ speed, flicker, leg, ...l }, i) => {
      const at = l.x - Math.round(camera * speed);
      const x = ((((at + 160) % BACKDROP_WIDTH) + BACKDROP_WIDTH) % BACKDROP_WIDTH) - 160;
      if (x < -l.radius || x > width + l.radius) return;
      if (leg !== undefined && leg !== (x < this.legs.x ? this.legs.now : this.legs.next)) return;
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
