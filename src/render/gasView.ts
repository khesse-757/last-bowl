import { Container, Sprite, Texture } from 'pixi.js';
import { GAS, strength, type Puff } from '../sim/gas';

/** The players' cloud colors, in player order: JARL, SPIDER, INK, COACH. */
export const CLOUDS = [0xff7a2f, 0xff3b4e, 0xa066ff, 0x3bd671] as const;

/** Friends' clouds are thinner than your own, so four of them never hide a fight. */
const FRIEND_GAS = 0.3;

/** Draws puffs into the gas field: soft discs added together, colored by player. */
export class GasView {
  readonly view = new Container();
  private readonly pool: Sprite[] = [];

  constructor() {
    const texture = softDisc();
    for (let i = 0; i < GAS.maxPuffs; i++) {
      const s = new Sprite(texture);
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.visible = false;
      this.pool.push(s);
      this.view.addChild(s);
    }
  }

  /** Low quality draws every other puff, twice as strong. */
  update(puffs: readonly Puff[], camera: number, lift: number, low: boolean, own = 15): void {
    this.pool.forEach((s, i) => {
      const p = puffs[i];
      s.visible = p !== undefined && !(low && p.id % 2 === 1);
      if (!p) return;
      s.position.set(p.x - camera, p.y - lift);
      s.width = s.height = p.radius * 2.5;
      s.tint = CLOUDS[p.color] ?? CLOUDS[0];
      s.alpha = Math.min(1, strength(p) * (low ? 0.9 : 0.5)) * ((own >> p.owner) & 1 ? 1 : FRIEND_GAS);
    });
  }
}

function softDisc(): Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const fill = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    fill.addColorStop(t, `rgba(255,255,255,${(1 - t * t) ** 2})`);
  }
  g.fillStyle = fill;
  g.fillRect(0, 0, size, size);
  return Texture.from(canvas);
}
