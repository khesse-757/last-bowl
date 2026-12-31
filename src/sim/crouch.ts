import { floorAt, solidUnder, toward } from './body';
import { BTN, dirX } from './input';
import type { Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Down on the ground crouches. Keep holding it on a platform and you drop through. Returns true while low. */
export function stepCrouch(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  const t = w.tune.crouch;
  // running diagonally down is still running, so only a clean press starts it
  const wants = !!(bits & BTN.down) && !!h.grounded && (h.crouch > 0 || !dirX(bits));
  if (!wants) {
    standTall(h);
    return false;
  }
  if (!h.crouch) w.emit('crouch', h.x, h.y, i);
  h.crouch = Math.min(255, h.crouch + 1);
  h.riseT = 255;
  h.vx = toward(h.vx, 0, 0.3);
  const dir = dirX(bits);
  if (dir) h.face = dir;
  h.aimX = dir;
  h.aimY = 0;
  if (h.y < floorAt(w, h.x) - 1 && h.crouch >= steps(t.dropMs) && !solidUnder(w, h)) {
    h.drop = 10;
    h.grabT = 40;
    h.crouch = h.grounded = h.ledge = 0;
  }
  return true;
}

/** A swing or shot looks at Down first, so holding Smash never keeps a hero from ducking or standing up. */
export function duckFirst(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (!h.grounded) return;
  const low = !!(bits & BTN.down) && (h.crouch > 0 || !dirX(bits));
  if (low && !h.crouch) {
    h.crouch = 1;
    h.riseT = 255;
    w.emit('crouch', h.x, h.y, i);
  } else if (!low) standTall(h);
}

export function standTall(h: Hero): void {
  if (h.crouch) h.riseT = 0;
  h.crouch = 0;
}
