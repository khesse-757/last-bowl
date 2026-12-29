import { FLOOR } from '../sim/rooms';
import { middle } from '../sim/director';
import type { World } from '../sim/world';

/** Follows the crew, looks a little ahead, and holds still for small moves. */
export class Camera {
  x = 0;
  lift = 0;
  shakeX = 0;
  shakeY = 0;
  /** The player this screen belongs to. */
  seat = 0;
  private ahead = 0;

  snap(w: World, width: number, lift: number): void {
    this.x = this.limit(middle(w) - width / 2, w, width);
    this.lift = lift;
    this.ahead = this.shakeX = this.shakeY = 0;
  }

  /** Centers the crew, but your own hero never gets closer than a third of the screen to an edge. */
  private limit(x: number, w: World, width: number): number {
    const me = w.heroes[this.seat];
    if (me?.on) x = Math.max(me.x - width * 0.68, Math.min(me.x - width * 0.32, x));
    return Math.max(0, Math.min(w.room.width - width, x));
  }

  /** `raise` is how far the lane sits above the bottom edge, to leave room for thumbs. */
  follow(w: World, width: number, raise: number): void {
    const crew = w.heroes.filter((h) => h.on);
    const lead = crew.reduce((n, h) => n + h.face * Math.min(1, Math.abs(h.vx)), 0) / Math.max(1, crew.length);
    this.ahead += (lead * 46 - this.ahead) * 0.03;
    const goal = this.limit(middle(w) + this.ahead - width / 2, w, width);
    this.x += (goal - this.x) * 0.12;
    // up on the platforms the picture comes back down, so nobody loses his head
    const top = Math.min(FLOOR, ...crew.map((h) => h.y));
    const goalY = Math.max(0, Math.min(raise, raise - (FLOOR - 70 - top)));
    this.lift += (goalY - this.lift) * 0.08;
    this.shakeX = Math.abs(this.shakeX) < 0.5 ? 0 : -this.shakeX * 0.74;
    this.shakeY = Math.abs(this.shakeY) < 0.5 ? 0 : -this.shakeY * 0.74;
  }

  shake(power: number, dir: number): void {
    if (power <= Math.abs(this.shakeX) + Math.abs(this.shakeY)) return;
    this.shakeX = dir * power;
    this.shakeY = power * (dir ? 0.55 : 1);
  }
}
