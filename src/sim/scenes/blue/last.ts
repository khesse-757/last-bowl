import { isRobot } from '../../bowls';
import { BTN } from '../../input';
import { FLOOR } from '../../rooms';
import { ACT } from '../../state';
import type { World } from '../../world';
import { peace } from '../peace';
import { BOWL, END } from './plan';
import { talk, TALK } from './voice';

/** Where everybody stands for it. */
export const PLACES = [-78, 78, -126, 126] as const;

/** `a` counts from the moment somebody lets go, 0 while everybody waits for that. */
export function lastStart(w: World): void {
  // nothing left to pick up, only dinner
  w.pickups = [];
  for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 100, hp: Math.max(h.hp, 60), act: ACT.free, t: 0, revive: 0 });
  talk(w, TALK.last[0]);
}

/** One last one, all four together. Then nothing at all. */
export function lastStep(w: World, gone: () => void): void {
  const { run } = w;
  peace(w);
  const crew = w.heroes.filter((h) => h.on);
  // they come to the bowl by themselves, it is dinner after all
  crew.forEach((h, n) => {
    const to = BOWL.x + (PLACES[n] ?? 0);
    h.x += Math.max(-2.4, Math.min(2.4, to - h.x));
    // and down on the floor, however high they were
    h.y = run.a && run.a > END.in ? h.y : Math.min(FLOOR, h.y + (run.a > 1 ? 9 : 0));
    if (run.a) h.vy = 0;
    h.face = Math.sign(BOWL.x - h.x) || 1;
  });
  const there = run.partT > 70;
  if (!run.a) {
    // a robot does not take this one away from you
    const people = w.heroes.filter((h, i) => h.on && !isRobot(w, i));
    const lets = (people.length ? people : crew).some(
      (h) => h.held & (BTN.special | BTN.smash | BTN.jump) || h.specialBuf || h.act === ACT.signature,
    );
    // whoever stands and looks for twenty seconds gets it anyway
    if (there && (lets || run.partT > 1200)) {
      run.a = 1;
      w.emit('breathein', BOWL.x, FLOOR - 40);
    }
    return;
  }
  run.a++;
  for (const h of crew)
    Object.assign(h, { vx: 0, act: ACT.free, jumpBuf: 0, smashBuf: 0, specialBuf: 0, supportBuf: 0, shootBuf: 0, combo: 0 });
  if (run.a === END.in) {
    w.emit('lastfart', BOWL.x, FLOOR - 20, -1, 4);
    w.emit('shake', BOWL.x, FLOOR, -1, 14, 0);
    // everybody in his own color, right where he stands, and those who are not here as well
    const here = crew.map((h) => h.kind);
    [...here, ...[0, 1, 2, 3].filter((k) => !here.includes(k))].slice(0, 4).forEach((kind, place) => {
      const x = BOWL.x + (PLACES[place] ?? 0);
      for (let n = 0; n < 12; n++) w.gas.emit(x, FLOOR - 16, Math.cos(n) * 3.4, -2 - (n % 4), kind, 1.3, 0, 0);
    });
  }
  if (run.a > END.in && run.a < END.out) for (const h of crew) Object.assign(h, { y: h.y - 1.1, vy: 0, grounded: 0 });
  else if (run.a >= END.out) for (const h of crew) Object.assign(h, { vy: 0, grounded: 0 });
  if (run.a === END.out) w.emit('hush', BOWL.x, 100);
  if (run.a === END.quiet) w.emit('moonlight', BOWL.x, 100);
  if (run.a >= END.light) gone();
}
