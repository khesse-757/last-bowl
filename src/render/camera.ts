import { leapAt } from '../sim/scenes/blue/flights';
import { MOVES, UP } from '../sim/scenes/blue/plan';
import { baseOf, STEP, topOf } from '../sim/scenes/finale';
import { FLOOR } from '../sim/rooms';
import { middle } from '../sim/director';
import { finaleFocus } from './finaleLights';
import { roofFocus } from './roofSet';
import { MINUTE } from '../sim/scenes/minute';
import { RUSH } from '../sim/scenes/rooms';
import { edgeAt, SEEN } from '../sim/scenes/rushCourse';
import { taleOf } from '../sim/scenes/tales';
import { MIDDLE, RING, theChamp } from '../sim/scenes/champ';
import type { World } from '../sim/world';

/** Follows the crew, looks a little ahead, and holds still for small moves. */
/** From the foot of a story bubble to its top, and a little air. */
const TALL = 92;

export class Camera {
  x = 0;
  lift = 0;
  shakeX = 0;
  shakeY = 0;
  private ahead = 0;
  private from = 0;
  private told = { t: 0, y: 0 };

  snap(w: World, width: number, lift: number): void {
    if (w.room.scene === RUSH) return this.runs(w, width, lift);
    this.x = this.limit(middle(w) - width / 2, w, width);
    this.lift = this.height(w, lift);
    this.ahead = this.shakeX = this.shakeY = 0;
  }

  /** Centers the crew, but your own hero never gets closer than a third of the screen to an edge. People who share a screen all stay on it. */
  private limit(x: number, w: World, width: number): number {
    // the menu has its buttons on the left
    if (w.room.place === 'menu') return middle(w) - width * (width < 520 ? 0.755 : 0.71);
    const mine = w.heroes.filter((h, i) => h.on && (w.screen >> i) % 2).map((h) => h.x);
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
    const mine = w.heroes.filter((h, i) => h.on && (w.screen >> i) % 2).map((h) => h.y);
    const { part, partT } = w.run;
    // a jump that knows where it goes takes the picture along
    if (w.room.scene === 8 && part === STEP.leap) {
      if (partT <= 1) this.from = this.lift;
      return this.from + (UP + raise - this.from) * leapAt(partT);
    }
    const mid = mine.reduce((a, b) => a + b, 0) / Math.max(1, mine.length);
    // on the roof it looks up, because that is where the helicopter is
    const lift = mid - (w.room.scene === 3 && w.run.part === 3 ? 226 : 165) + raise * 0.4;
    // on the fire escape the picture leans down a little to keep the Stink in it
    const lean = w.room.scene === 3 && w.run.part < 3 ? Math.max(0, Math.min(44, w.run.a + 20 - (lift + 270))) : 0;
    return Math.max(topOf(w) ?? 0, Math.min(raise, lift + lean));
  }

  /** `raise` is how far the lane sits above the bottom edge, to leave room for thumbs. */
  follow(w: World, width: number, raise: number): void {
    // nobody steers this one, it runs away from everybody at its own pace
    if (w.room.scene === RUSH) return this.runs(w, width, raise);
    const crew = w.heroes.filter((h) => h.on);
    const lead = crew.reduce((n, h) => n + h.face * Math.min(1, Math.abs(h.vx)), 0) / Math.max(1, crew.length);
    this.ahead += (lead * 46 - this.ahead) * 0.03;
    const goal = this.limit(middle(w) + this.ahead - width / 2, w, width);
    this.x += (goal - this.x) * 0.12;
    // up on the platforms the picture comes back down, so nobody at this screen loses his head
    const top = Math.min(FLOOR + baseOf(w), ...w.heroes.filter((h, i) => h.on && (w.screen >> i) % 2).map((h) => h.y));
    // on the moon the street is somewhere else
    const base = baseOf(w);
    const goalY = base + Math.max(0, Math.min(raise, raise - (FLOOR + base - 70 - top)));
    const { part, partT } = w.run;
    const last = w.room.scene === 8;
    // a phone raises the picture for thumbs. While somebody tells his story it comes down again, or the top of the bubble is gone
    const tale = taleOf(w);
    if (tale) this.told = { t: 30, y: Math.max(0, tale.y - TALL) };
    else this.told.t = Math.max(0, this.told.t - 1);
    // whoever has fallen into the room is in the room
    const tall = topOf(w) !== undefined && !base && !(last && part === STEP.inside && partT > 90);
    // a long fall is faster than any climb, but the picture never starts one with a jerk
    const falls = last && (part === STEP.dinner || part === STEP.fall || (part === STEP.inside && partT < 90));
    const speed = last && part === STEP.leap ? 1 : falls ? Math.min(0.24, part === STEP.inside ? 1 : 0.06 + partT * 0.008) : 0.08;
    // it looks up after the bowl
    const most = this.told.t ? this.told.y : Infinity;
    const looks = last && part === STEP.rises && partT > MOVES.goes && partT < MOVES.sinks ? 0 : Math.min(most, goalY);
    this.lift += ((tall ? this.height(w, raise) : looks) - this.lift) * speed;
    this.shakeX = Math.abs(this.shakeX) < 0.5 ? 0 : -this.shakeX * 0.74;
    this.shakeY = Math.abs(this.shakeY) < 0.5 ? 0 : -this.shakeY * 0.74;
  }

  /** Rooftop Rush: what the sim calls the picture, in the middle of the one on this screen. */
  private runs(w: World, width: number, raise: number): void {
    this.x = edgeAt(w.run.part ? MINUTE : w.run.partT) - (width - SEEN) / 2;
    this.lift = raise;
    this.shakeX = this.shakeY = 0;
  }

  shake(power: number, dir: number): void {
    if (power <= Math.abs(this.shakeX) + Math.abs(this.shakeY)) return;
    this.shakeX = dir * power;
    this.shakeY = power * (dir ? 0.55 : 1);
  }
}
