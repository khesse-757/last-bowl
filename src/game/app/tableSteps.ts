// Playing together, step by step: votes, skips and the line about the connection.
import { BTN } from '../../sim/input';
import { el } from '../../ui/dom';
import type { Evening } from '../evening';
import type { App } from './app';
import { walk } from './plays';
import { onButton, afterStep, canSkip } from './steps';

export function stepTogether(app: App, e: Evening, people: readonly number[], held: boolean, pressed: boolean): void {
  e.tick();
  if (app.evening !== e) return;
  netLine(app, e);
  const s = app.session;
  if (!s) {
    const w = app.table ?? app.title;
    if (!app.table) app.life.step(w);
    app.view.step(w);
    return;
  }
  const all = people.reduce((n, bits) => n | bits, 0);
  const fresh = all & ~app.was;
  app.was = all;
  if (app.view.travels) {
    walk(app, s, app.skips || pressed);
    app.skips = false;
    return;
  }
  if (app.confirm && app.screen) {
    if (++app.waited > 20 && fresh & app.confirmBy && !onButton(app)) app.confirm();
    if (app.confirmBy === BTN.skip) countSkips(e, app.stories?.button);
    return holdsSkip(app, e, held);
  }
  if (app.again && ++app.waited > 60 && fresh & (BTN.jump | BTN.smash) && !onButton(app)) app.again();
  if (!e.runs) return;
  // a press of mine is a vote. What all of us want comes back as `skips`, and only the host's game listens to it
  const skip = app.skips && !!e.host;
  const taps = pressed || (app.skips && !e.host);
  app.skips = false;
  if (taps && canSkip(s.world)) e.skip();
  holdsSkip(app, e, held);
  const busy = !!app.screen;
  s.step(people.map((bits) => (busy ? 0 : bits & ~BTN.skip) | (skip ? BTN.skip : 0)));
  app.skipButton.hidden = busy || !canSkip(s.world);
  countSkips(e, app.skipButton);
  afterStep(app, s, skip);
}

/** Behind `?net` and `?debug`: how the connection is doing. */
export function netLine(app: App, e: Evening): void {
  if (!app.link.has('net') && !app.link.has('debug')) return;
  app.line ??= app.root.appendChild(el('p', 'net-line'));
  if (++app.lineT % 20 === 0) app.line.textContent = e.stats;
}

/** How many want to skip this. */
export function countSkips(e: Evening, on?: HTMLElement): void {
  const [have, need] = e.state?.skip ?? [0, 0];
  const text = have ? `Skip ${have}/${need}` : 'Skip';
  if (on && on.textContent !== text) on.textContent = text;
}

/** The host can skip alone, if he means it: two seconds. */
export function holdsSkip(app: App, e: Evening, held: boolean): void {
  app.skipSince = held || app.root.querySelector('button.skip:active') ? app.skipSince + 1 : 0;
  if (app.skipSince === 120) e.host?.vote(e.host.me, true);
}
