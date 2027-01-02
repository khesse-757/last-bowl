import { fullTank } from '../sim/flight';
import { ACT, HERO, type Hero } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import type { Desk } from './desk';

/** The little things a hero has to know about himself: bricks in the barrel, flight in the tank, when to strike the ball. */
export function heroMarks(desk: Desk, g: CanvasRenderingContext2D, w: World, h: Hero, x: number, y: number): void {
  const dot = (dx: number, dy: number, size: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x + dx), Math.round(y + dy), size, size);
  };
  if (h.act === ACT.down || h.act === ACT.signature) return;
  if (h.kind === HERO.coach && !h.grounded && h.fuel < fullTank(w)) {
    const left = h.fuel / fullTank(w);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      dot(Math.cos(a) * 7 - 1 - h.face * 20, Math.sin(a) * 7 - 40, 2, i / 16 < left ? (left < 0.3 ? '#ff5f6b' : '#8affb0') : '#2a1c44');
    }
  }
  if (h.kind === HERO.jarl && h.ammo < w.tune.bricks.shells) {
    const top = h.godT ? -86 : -66;
    const wide = w.tune.bricks.shells * 11 + 2;
    if (!desk.ask('marks', { x: Math.round(x - 11), y: Math.round(y + top), w: wide, h: 7 })) return;
    for (let i = 0; i < w.tune.bricks.shells; i++) {
      g.fillStyle = '#120a20';
      g.fillRect(Math.round(x - 11 + i * 11), Math.round(y + top), 10, 7);
      const full = i < h.ammo || (!h.ammo && h.reloadT < steps(w.tune.bricks.reloadMs) * 0.4 && i === 0);
      g.fillStyle = full ? '#ffc145' : '#4a3570';
      g.fillRect(Math.round(x - 10 + i * 11), Math.round(y + top + 1), 8, 5);
    }
  }
  // the ring closes on the ball: strike before it is gone
  if (h.kind === HERO.spider && h.ammo && h.reloadT > 0) {
    const r = 5 + (h.reloadT / steps(w.tune.ball.windowMs)) * 9;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      dot(Math.cos(a) * r + h.face * 13, Math.sin(a) * r - 6, 1, h.heat > 1 ? '#ffd34d' : '#fff6d8');
    }
  }
}
