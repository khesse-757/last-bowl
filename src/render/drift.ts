import { Container, type Sprite, type Texture } from 'pixi.js';
import { strength, type Puff } from '../sim/gas';
import type { FogHoles } from '../sim/fog';
import type { Rng } from '../sim/rng';
import { bitSprite } from './backdrop';
import { WORLD } from './view';

interface Leaf {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  phase: number;
  row: number;
}

const FLIES = 16;

/** Falling leaves that gas can blow about, and flies that only live in fog. Looks only, never rules. */
export class Drift {
  readonly view = new Container();
  private readonly leaves: Leaf[] = [];
  private readonly flies: { sprite: Sprite; seed: number }[] = [];

  constructor(
    private readonly bits: Texture[],
    private readonly rng: Rng,
    count: number,
  ) {
    for (let i = 0; i < count; i++) this.leaves.push(this.leaf());
    for (let i = 0; i < FLIES; i++) this.flies.push({ sprite: this.add(12), seed: rng.next() * 100 });
  }

  private add(cell: number): Sprite {
    const s = bitSprite(this.bits[cell] as Texture);
    this.view.addChild(s);
    return s;
  }

  private leaf(): Leaf {
    const { rng } = this;
    const row = rng.int(0, 2);
    const fall = { vx: -0.12 - rng.next() * 0.25, vy: 0.22 + rng.next() * 0.3, spin: 5 + rng.next() * 6 };
    return { sprite: this.add(row * 4), x: rng.next() * 700, y: rng.next() * 260, phase: rng.next() * 9, row, ...fall };
  }

  /** `share` is how many leaves the quality tier allows, 0 to 1. */
  update(
    time: number,
    camera: number,
    lift: number,
    width: number,
    puffs: readonly Puff[],
    fog: FogHoles,
    amount: number,
    share: number,
  ): void {
    this.leaves.forEach((l, i) => {
      l.sprite.visible = i < this.leaves.length * share;
      const sway = Math.sin(time * 1.7 + l.phase);
      for (const p of puffs) {
        const dx = l.x - (p.x - camera);
        const dy = l.y + lift - p.y;
        const d = Math.hypot(dx, dy) + 1;
        if (d > p.radius * 1.6) continue;
        const push = (0.16 * strength(p)) / d;
        l.vx += dx * push + p.vx * 0.02;
        l.vy += dy * push - 0.012;
      }
      l.vx += (-0.2 + sway * 0.25 - l.vx) * 0.03;
      l.vy += (0.32 + Math.abs(sway) * 0.12 - l.vy) * 0.03;
      l.x += l.vx;
      l.y += l.vy;
      if (l.y > WORLD.height + 6) Object.assign(l, { y: -6, x: this.rng.next() * (width + 80) });
      if (l.y < -40) l.y = -8;
      if (l.x < -8) l.x = width + 8;
      if (l.x > width + 60) l.x = -8;
      const frame = Math.floor(time * l.spin * 0.7 + l.phase) & 3;
      l.sprite.texture = this.bits[l.row * 4 + frame] as Texture;
      l.sprite.position.set(Math.round(l.x) + 0.5, Math.round(l.y) + 0.5);
    });
    this.moveFlies(time, camera, lift, width, fog, amount);
  }

  private moveFlies(time: number, camera: number, lift: number, width: number, fog: FogHoles, amount: number): void {
    const reach = width * Math.min(1, amount * 1.7 - 0.3);
    this.flies.forEach(({ sprite, seed }, i) => {
      const home = ((seed * 61.7) % 1) * width;
      const x = home + Math.sin(time * 1.9 + seed) * 11 + Math.sin(time * 6.3 + seed * 3) * 4;
      const y = 70 + ((seed * 37.3) % 1) * 130 + Math.cos(time * 2.6 + seed * 2) * 9;
      sprite.visible = home < reach && fog.at(x + camera, y + lift) < 0.35;
      sprite.texture = this.bits[12 + (Math.floor(time * 18 + i) & 1)] as Texture;
      sprite.position.set(Math.round(x) + 0.5, Math.round(y) + 0.5);
    });
  }
}
