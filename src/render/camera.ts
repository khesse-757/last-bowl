import { STEP, topOf } from '../sim/scenes/finale';
import { FLOOR } from '../sim/rooms';
import { middle } from '../sim/director';
import { finaleFocus } from './finaleSet';
import { roofFocus } from './roofSet';
import { MIDDLE, RING, theChamp } from '../sim/scenes/champ';
import type { World } from '../sim/world';

/** Follows the crew, looks a little ahead, and holds still for small moves. */
export class Camera {
  x = 0;
  lift = 0;
  shakeX = 0;
  shakeY = 0;
  private ahead = 0;

  snap(w: World, width: number, lift: number): void {
    this.x = this.limit(middle(w) - width / 2, w, width);
    this.lift = this.height(w, lift);
    this.ahead = this.shakeX = this.shakeY = 0;
  }

  /** Centers the crew, but your own hero never gets closer than a third of the screen to an edge. People who share a screen all stay on it. */
  private limit(x: number, w: World, width: number): number {
    const mine = w.heroes.filter((h, i) => h.on && ((w.run.people || 1) >> i) % 2).map((h) => h.x);
    const [left, right] = [Math.min(...mine), Math.max(...mine)];
    // a pair that stands far apart gets less room at the edges
    const edge = Math.min(width * 0.32, (width - (right - left)) / 2);
    // a match has both corners in the picture, or at least both fighters
    if (w.room.scene === 6 && w.run.part >= 2) {
      const f = theChamp(w);
      const mid = width > RING.to - RING.from ? MIDDLE : (middle(w) + (f?.x ?? MIDDLE)) / 2;
      return Math.min(w.room.width - width, mid - width / 2);
    }
    const focus = w.room.scene === 8 ? finaleFocus(w) : w.room.scene === 4 ? roofFocus(w) : null;
    if (focus !== null) return Math.max(0, Math.min(w.room.width - width, focus - width / 2));
    if (mine.length) x = Math.max(right - width + edge, Math.min(left - edge, x));
    // a tower narrower than the screen stands in the middle of it
    if (w.room.width < width) return (w.room.width - width) / 2;
    return Math.max(0, Math.min(w.room.width - width, x));
  }

  /** In a tower the picture climbs along, with more room above than below. */
  private height(w: World, raise: number): number {
    if (!topOf(w)) return raise;
    const mine = w.heroes.filter((h, i) => h.on && ((w.run.people || 1) >> i) % 2).map((h) => h.y);
    const mid = mine.reduce((a, b) => a + b, 0) / Math.max(1, mine.length);
    // on the roof it looks up, because that is where the helicopter is
    const lift = mid - (w.room.scene === 3 && w.run.part === 3 ? 226 : 165) + raise * 0.4;
    // on the fire escape the picture leans down a little to keep the Stink in it
    const lean = w.room.scene === 3 && w.run.part < 3 ? Math.max(0, Math.min(44, w.run.a + 20 - (lift + 270))) : 0;
    return Math.max(topOf(w) ?? 0, Math.min(raise, lift + lean));
  }

  /** `raise` is how far the lane sits above the bottom edge, to leave room for thumbs. */
  follow(w: World, width: number, raise: number): void {
    const crew = w.heroes.filter((h) => h.on);
    const lead = crew.reduce((n, h) => n + h.face * Math.min(1, Math.abs(h.vx)), 0) / Math.max(1, crew.length);
    this.ahead += (lead * 46 - this.ahead) * 0.03;
    const goal = this.limit(middle(w) + this.ahead - width / 2, w, width);
    this.x += (goal - this.x) * 0.12;
    // up on the platforms the picture comes back down, so nobody at this screen loses his head
    const top = Math.min(FLOOR, ...w.heroes.filter((h, i) => h.on && ((w.run.people || 1) >> i) % 2).map((h) => h.y));
    const goalY = Math.max(0, Math.min(raise, raise - (FLOOR - 70 - top)));
    // a long fall is faster than any climb
    const falls = w.room.scene === 8 && w.run.part === STEP.dinner;
    this.lift += ((topOf(w) ? this.height(w, raise) : goalY) - this.lift) * (falls ? 0.24 : 0.08);
    this.shakeX = Math.abs(this.shakeX) < 0.5 ? 0 : -this.shakeX * 0.74;
    this.shakeY = Math.abs(this.shakeY) < 0.5 ? 0 : -this.shakeY * 0.74;
  }

  shake(power: number, dir: number): void {
    if (power <= Math.abs(this.shakeX) + Math.abs(this.shakeY)) return;
    this.shakeX = dir * power;
    this.shakeY = power * (dir ? 0.55 : 1);
  }
}
