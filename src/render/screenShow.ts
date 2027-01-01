import { clockOf } from '../sim/signatures';
import { FLOOR } from '../sim/rooms';
import { missing, SPOTS } from '../sim/scenes/blue/boyz';
import { BOYZ } from '../sim/scenes/blue/plan';
import { ACT, HERO, ZONE, type SimEvent, type Zone } from '../sim/state';
import type { World } from '../sim/world';
import { CLOUDS } from './gasView';

type Rgb = readonly [number, number, number];

/** What the shader paints over the whole picture. */
export interface Show {
  /** 0 to 1: how far the street steps back. */
  dim: number;
  /** x and y on screen, how far the light has rolled, how strong it is. */
  blast: readonly [number, number, number, number];
  a: Rgb;
  b: Rgb;
}

const rgb = (c: number): Rgb => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
/** Each signature's own second color. In a link, a friend's cloud color takes its place. */
const SECOND = [0x5a7cff, 0xffc145, 0xff7ab0, 0xffe27a] as const;
const NONE: Show = { dim: 0, blast: [0, 0, 0, 0], a: [0, 0, 0], b: [0, 0, 0] };

/**
 * Four signatures at once would be soup, so only one of them ever gets the whole screen:
 * The Big One first, then your own, then the one that started last.
 */
export class ScreenShow {
  private big = { t: 99, x: 0 };
  /** The flash of a full charge or a cannon. Short, and only yours. */
  private flash = { t: 99, x: 0, y: 0, ink: 1 };

  on(e: SimEvent, me = 0): void {
    if (e.type === 'bigone') this.big = { t: 0, x: e.x };
    if (e.type === 'restart') this.big.t = 99;
    if ((e.type === 'boom' && e.n === 2 && e.who === me) || (e.type === 'crater' && e.who === me))
      this.flash = { t: 0, x: e.x, y: e.y, ink: e.type === 'boom' ? 1 : 0 };
  }

  step(): void {
    this.big.t++;
    this.flash.t++;
  }

  private short(camera: number, lift: number, most: number): Show {
    const { t, x, y, ink } = this.flash;
    if (t > 13) return NONE;
    const [a, b] = ink ? [0x8f5aff, 0xffb0f0] : [0xff9a3c, 0xffe27a];
    return { dim: 0, blast: [x - camera, y - lift, 14 + t * 11, most * 0.7 * (1 - t / 14)], a: rgb(a), b: rgb(b) };
  }

  pick(w: World, camera: number, lift: number, gentle: boolean): Show {
    const most = gentle ? 0.4 : 1;
    const { t, x } = this.big;
    if (t < 60) {
      const pair = Math.floor(t / 8) % 2 ? ([0, 3] as const) : ([2, 1] as const);
      return {
        dim: 0,
        blast: [x - camera, FLOOR - 20 - lift, 40 + t * 13, most * (1 - t / 60)],
        a: rgb(CLOUDS[pair[0]]),
        b: rgb(CLOUDS[pair[1]]),
      };
    }
    const boyz = w.zones.find((z) => z.kind === ZONE.boyz);
    if (boyz) return cameoShow(w, boyz, camera, lift, most);
    const acting = w.heroes.filter((h) => h.on && h.act === ACT.signature && h.t > 1);
    const own = w.heroes[w.me];
    const h = own && acting.includes(own) ? own : acting.sort((p, q) => p.t - q.t)[0];
    if (!h) return this.short(camera, lift, most);
    const { hit, last } = clockOf(h);
    const since = h.t - hit;
    const waiting = h.t >= last;
    const dim = since < 0 ? Math.min(1, h.t / 14) : waiting ? 0.8 : Math.max(0, 1 - since / 26);
    // COACH's half second: even the light holds its breath
    const deep = h.kind === HERO.coach && h.t > 66 && since < 0 ? 1.25 : 1;
    const friend = w.heroes.find((o, i) => o !== h && o.on && (w.run.linkMask >> i) & 1);
    const linked = friend && (w.run.linkMask >> w.heroes.indexOf(h)) & 1;
    return {
      dim: (Math.round(dim * 5) / 5) * 0.8 * deep,
      blast:
        since < 0 || waiting
          ? [0, 0, 0, 0]
          : [
              h.x + (h.kind === HERO.jarl ? h.face * 50 : 0) - camera,
              h.y - (h.kind === HERO.spider ? 134 : 22) - lift,
              20 + since * 15,
              most * Math.max(0, 1 - since / 40),
            ],
      a: rgb(CLOUDS[h.kind] ?? CLOUDS[0]),
      b: rgb(linked ? (CLOUDS[friend.kind] ?? CLOUDS[0]) : (SECOND[h.kind] ?? SECOND[0])),
    };
  }
}

/** Time stands still, everything steps back, and each of them gets his own light. */
function cameoShow(w: World, z: Zone, camera: number, lift: number, most: number): Show {
  const n = Math.floor((z.t - BOYZ.still - BOYZ.hits) / BOYZ.each);
  const since = z.t - BOYZ.still - BOYZ.hits - n * BOYZ.each;
  const kind = missing(w)[n];
  const dim = Math.min(1, z.t / 12) * 0.8;
  if (kind === undefined || n < 0) return { ...NONE, dim };
  return {
    dim: Math.max(0.35, dim - 0.4 * (1 - Math.min(1, since / 26))),
    blast: [SPOTS[n % SPOTS.length]! - camera, FLOOR - 26 - lift, 20 + since * 15, most * Math.max(0, 1 - since / 40)],
    a: rgb(CLOUDS[kind] ?? CLOUDS[0]),
    b: rgb(SECOND[kind] ?? SECOND[0]),
  };
}
