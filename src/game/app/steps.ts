// Sixty times a second, whatever is on the screen.
import { readPads } from '../../input/gamepad';
import { BTN } from '../../sim/input';
import { PHASE } from '../../sim/state';
import type { World } from '../../sim/world';
import { keepCrowd } from '../crowd';
import { learnWay, loadWaves, saveWave } from '../settings';
import { timeText } from '../clock';
import { storyCue } from '../../audio/stings';
import { canSkipDinner } from '../../sim/scenes/booth';
import { facing, metAs } from '../../ui/bossPages';
import { atLastBowl, canSkip as canSkipChange } from '../../sim/scenes/finale';
import { lastCall } from '../../sim/scenes/blue/last';
import { OUTRO, outroOver } from '../../sim/scenes/outro';
import { bestFor, crewOf } from '../waves';
import { schoolOut, taskOf } from '../../sim/scenes/school';
import { pointsAt } from '../../ui/lessonBoard';
import { FRESH, SCENE_ROOMS } from '../../sim/scenes/rooms';
import { Session } from '../session';
import type { App } from './app';
import { listen } from './sound';
import { walk } from './plays';
import { passed, sceneDone, gameOver } from './after';
import { overTogether } from './table';
import { stepTogether } from './tableSteps';

/** One rule for every scene without a fight: Skip is there, and nothing else skips. */
export const canSkip = (w: World): boolean =>
  canSkipDinner(w) || canSkipChange(w) || (!!w.room.scene && w.run.phase === PHASE.done && w.run.t > OUTRO.fart);

/** Somebody walked to a button with the keyboard. Space then belongs to that button and is not a jump. */
export function onButton(app: App): boolean {
  return app.steer.aims || !!app.screen?.querySelector('button:focus-visible');
}

export function step(app: App): void {
  listen(app);
  const people = app.controls.read();
  // also behind a screen, so a press that closed one is not a new press after it
  const held = people.some((bits) => bits & BTN.skip);
  const pressed = held && !app.skipHeld;
  app.skipHeld = held;
  // a story only listens to Skip
  if ((app.screen || app.veil) && !(app.confirm && app.confirmBy === BTN.skip))
    app.steer.pads(readPads().reduce((all, p) => all | p.bits, 0));
  if (app.evening) return stepTogether(app, app.evening, people, held, pressed);
  if (!app.session) {
    app.life.step(app.title);
    app.view.step(app.title);
    return;
  }
  if (app.again && app.session.world.run.phase === PHASE.over) {
    // a fresh press of Jump or Smash is as good as the button
    const now = people.reduce((all, bits) => all | bits, 0) & (BTN.jump | BTN.smash);
    if (++app.waited > 60 && now & ~app.was && !onButton(app)) app.again();
    app.was = now;
    return;
  }
  if (app.confirm && app.screen) {
    const now = people.reduce((all, bits) => all | bits, 0) & app.confirmBy;
    if (++app.waited > 20 && now & ~app.was && !onButton(app)) app.confirm();
    app.was = now;
    return;
  }
  if (app.screen) return;
  const skip = app.skips || pressed;
  app.skips = false;
  if (app.view.travels) return walk(app, app.session, skip);
  app.session.step(people.map((bits) => (skip ? bits | BTN.skip : bits & ~BTN.skip)));
  app.skipButton.hidden = !canSkip(app.session.world);
  if (app.link.has('crowd')) keepCrowd(app.session.world);
  afterStep(app, app.session, skip);
}

/** What a step means for the buttons, the records and the next screen. */
export function afterStep(app: App, s: Session, skip: boolean): void {
  const { world } = s;
  const host = !app.evening || !!app.evening.host;
  const boss = world.run.tick % 30 ? -1 : facing(world);
  if (boss >= 0) learnWay(metAs(boss));
  const me = world.heroes[world.me];
  const last = atLastBowl(world);
  // his part is done, now it is up to his friends
  const letGo = last && !!((world.run.b >> world.me) & 1);
  app.controls.touch.works(
    world.room.school
      ? (taskOf(world)?.hands ?? 0)
      : world.room.scene === FRESH
        ? BTN.jump | BTN.smash
        : last
          ? world.run.a || letGo
            ? 0
            : BTN.special
          : ~0,
  );
  app.controls.touch.call(lastCall(world) && !letGo);
  const level = world.room.scene ?? 0;
  const timed = level > 0 && level <= SCENE_ROOMS.length && (app.settings.clock || world.run.phase === PHASE.done);
  const all = app.clock.total ? timeText(app.clock.total) : '';
  app.hud.times = timed ? { level: timeText(app.clock.lap(level), true), all, best: '', ahead: false } : null;
  app.controls.touch.point(world.room.school ? pointsAt(world) : 0);
  if (world.room.school && me && schoolOut(world)) return passed(app, app.session!, me.kind);
  if (me) app.controls.touch.meter(me.gas, app.tune.gas.supportCost, app.tune.gas.boostCost, me.special);
  if (!host) return;
  if (world.run.phase === PHASE.done) {
    // once everybody posed and said his line, anybody in a hurry may skip the way out
    if (world.run.t > OUTRO.fart && skip) app.hurry = true;
    return outroOver(world) || app.hurry ? sceneDone(app) : undefined;
  }
  if (world.run.phase === PHASE.over && world.run.t === 50) return app.evening ? overTogether(app, true) : gameOver(app);
  // every new wave and every ending starts a fresh count
  if (world.run.t !== 1 || world.room.scene) return;
  const crew = crewOf(world);
  if (app.toBeat < 0) app.toBeat = bestFor(loadWaves(), crew);
  // the first run ever has nothing to beat
  const best = saveWave(world.run.bestWave, crew);
  if (app.evening && world.run.bestWave) app.evening.host?.best(world.run.bestWave, crew);
  if (!best || !app.toBeat || world.run.bestWave <= app.toBeat || app.toldBest) return;
  app.toldBest = true;
  app.hud.big.record(`Wave ${world.run.wave}`);
  storyCue(app.synth, 4, 2);
}
