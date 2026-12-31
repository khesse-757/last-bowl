import { SIGN } from '../sim/signatures';
import { ACT, HERO, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';

/** Every bolt in the game: the one JARL calls down, the one that crosses the screen, and the small ones between foes. */
export class Thunder {
  private zaps: { x: number; y: number; dx: number; dy: number; t: number }[] = [];

  private strikes: { x: number; y: number; t: number }[] = [];

  on(e: SimEvent): void {
    // the Sky Hammer of a thunder god
    if (e.type === 'skyhammer' && e.dir) this.strikes.push({ x: e.x, y: e.y, t: 0 });
    if (e.type === 'zap') this.zaps.push({ x: e.x, y: e.y, dx: e.n, dy: e.dir, t: 0 });
    if (e.type === 'restart') this.zaps = [];
  }

  step(): void {
    this.zaps = this.zaps.filter((z) => ++z.t < 11);
    this.strikes = this.strikes.filter((s) => ++s.t < 16);
  }

  draw(to: Flat, w: World): void {
    for (const z of this.zaps) to.bolt(z.x + z.dx, z.y + z.dy, z.x, z.y, z.t < 6 ? 3 : 2, Math.floor(z.t / 3) + z.x, 7);
    for (const s of this.strikes) if (s.t % 7 < 5) to.bolt(s.x + 26, s.y - 270, s.x, s.y - 4, s.t < 8 ? 7 : 3, Math.floor(s.t / 3) + 3, 16);
    for (const h of w.heroes) {
      if (!h.on || h.kind !== HERO.jarl) continue;
      const beat = Math.floor(w.run.tick / 3);
      if (h.godT && h.act !== ACT.signature && w.run.tick % 26 < 5)
        to.bolt(h.x - h.face * 24, h.y - 78, h.x - h.face * 14, h.y - 40, 2, beat, 5);
      if (h.act !== ACT.signature) continue;
      const { hit } = SIGN[0];
      const axe = [h.x - h.face * 10, h.y - 84] as const;
      if (h.t >= 48 && h.t < 72 && h.t % 8 < 6) to.bolt(axe[0] + 30, axe[1] - 220, ...axe, 5, beat, 16);
      const since = h.t - hit;
      if (since < 0 || since > 24) continue;
      const far = Math.min(w.tune.sign.line, 60 + since * 34);
      const size = since < 14 ? 9 : 24 - since;
      to.bolt(h.x + h.face * 34, h.y - 14, h.x + h.face * far, h.y - 16, size, beat, 12);
      if (since < 10) to.bolt(h.x + h.face * 34, h.y - 260, h.x + h.face * 34, h.y - 6, size, beat + 5, 18);
    }
  }
}
