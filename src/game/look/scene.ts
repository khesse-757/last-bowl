import { Drift } from '../../render/drift';
import { GasView } from '../../render/gasView';
import { Hero, type HeroSheet } from '../../render/hero';
import type { Light, Pipeline } from '../../render/pipeline';
import { STREET_WIDTH, Street } from '../../render/street';
import { WORLD } from '../../render/view';
import { FogHoles } from '../../sim/fog';
import { GasField } from '../../sim/gas';
import { Rng } from '../../sim/rng';
import type { LookState } from './panel';

const FEET = 234;
const STEP = 1 / 60;
const RUN_SPEED = 1.9;
/** Drawing of the swing where the hammer lands, and how far in front of him. */
const IMPACT = { drawing: 4, reach: 43 };
const CAST: Record<LookState['route'], HeroSheet[]> = {
  a: ['jarl-a'],
  b: ['jarl-b'],
  both: ['jarl-a', 'jarl-b'],
  crew: ['jarl-b', 'spider', 'ink', 'coach'],
};

export class LookScene {
  readonly holes = new FogHoles(STREET_WIDTH, WORLD.height);
  camera = 0;
  shake = 0;
  time = 0;
  width: number = WORLD.minWidth;
  private readonly gas = new GasField(new Rng(9));
  private readonly gasView = new GasView();
  private readonly heroes = new Map<HeroSheet, { hero: Hero; x: number }>();
  private street!: Street;
  private drift!: Drift;

  constructor(private readonly state: LookState) {}

  async load(pipeline: Pipeline): Promise<void> {
    const names: HeroSheet[] = ['jarl-a', 'jarl-b', 'spider', 'ink', 'coach'];
    const [street, ...heroes] = await Promise.all([Street.load(), ...names.map((n) => Hero.load(n))]);
    this.street = street;
    this.drift = new Drift(street.bits, new Rng(31), 44);
    pipeline.scene.addChild(street.back);
    heroes.forEach((hero, i) => {
      this.heroes.set(names[i] as HeroSheet, { hero, x: 0 });
      pipeline.scene.addChild(hero.color);
      pipeline.normals.addChild(hero.normal);
    });
    pipeline.scene.addChild(this.drift.view, street.front);
    pipeline.gas.addChild(this.gasView.view);
    this.restart();
  }

  /** Puts the chosen cast on the lane and starts the chosen move from its first drawing. */
  restart(): void {
    const cast = CAST[this.state.route];
    for (const { hero } of this.heroes.values()) hero.visible = false;
    cast.forEach((name) => {
      const entry = this.heroes.get(name);
      if (!entry) return;
      entry.hero.visible = true;
      entry.hero.play(this.clip);
    });
    this.layout();
  }

  /** Spreads the cast across the current width without touching their animation. */
  layout(): void {
    const cast = CAST[this.state.route];
    const gap = cast.length > 2 ? 74 : 132;
    cast.forEach((name, i) => {
      const entry = this.heroes.get(name);
      if (entry) entry.x = this.width / 2 + (i - (cast.length - 1) / 2) * gap;
    });
  }

  /** The whole crew only stands, because Gate 1 draws moves for JARL alone. */
  private get clip(): LookState['clip'] {
    return this.state.route === 'crew' ? 'idle' : this.state.clip;
  }

  /** Leaves a cloud at a point on screen, in world pixels. */
  puff(x: number, y: number, vx: number, vy: number): void {
    this.gas.emit(x + this.camera, y, vx, vy, Number(this.state.cloud));
  }

  step(quality: number): void {
    this.time += STEP;
    if (this.clip === 'run') this.camera += RUN_SPEED;
    this.shake = Math.abs(this.shake) < 0.5 ? 0 : -this.shake * 0.72;
    for (const name of CAST[this.state.route]) {
      const entry = this.heroes.get(name);
      if (!entry) continue;
      const started = entry.hero.advance(STEP);
      entry.hero.place(entry.x, FEET);
      if (entry.hero.clip === 'swing' && started === IMPACT.drawing) this.land(entry.x + IMPACT.reach);
      if (entry.hero.clip === 'run' && started % 4 === 1) this.gas.emit(entry.x - 14 + this.camera, FEET - 8, 0.3, -0.2, 0, 0.45);
    }
    this.gas.step();
    this.holes.step(this.gas.puffs);
    const share = quality === 0 ? 0.5 : 1;
    this.drift.update(this.time, this.camera, this.width, this.gas.puffs, this.holes, Number(this.state.fog), share);
  }

  private land(x: number): void {
    this.shake = 4;
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) this.gas.emit(x + this.camera + s * 24, FEET - 3, s * (1.3 + i * 0.8), -0.1 * i, 0, 0.42);
    this.holes.punch(x + this.camera, FEET - 20, 60, 0.9);
  }

  draw(low: boolean): Light[] {
    this.street.scroll(this.camera);
    this.gasView.update(this.gas.puffs, this.camera, low);
    return this.street.lights(this.camera, this.width, this.time).slice(0, low ? 4 : 12);
  }
}
