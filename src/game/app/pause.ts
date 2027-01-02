// Pause, and who comes to the Back Room.
import { BTN } from '../../sim/input';
import { PHASE } from '../../sim/state';
import { pauseScreen } from '../../ui/menus';
import { callScreen } from '../../ui/training';
import type { App } from './app';
import { speaker } from './sound';
import { leave } from './after';

/** Who comes to the Back Room. The game waits until that is settled. */
export function callSomebody(app: App): void {
  const w = app.session?.world;
  if (!w?.room.practice) return;
  app.show(callScreen(app.view.sheets, w, () => app.show(null)));
  app.paused = true;
}

export function togglePause(app: App, fresh = true): void {
  if (app.evening) return app.session && !app.screen ? app.evening.pause(true) : undefined;
  if (!app.session) return;
  // closing the pictures would be a skip, and only Skip skips
  if (app.confirm && app.confirmBy === BTN.skip) return;
  const { run } = app.session.world;
  // the card after a scene has its own way on. Closing it would leave everybody standing there
  if (app.screen && !app.paused && (run.phase === PHASE.over || (run.phase === PHASE.done && !!app.screen))) return;
  // a page has its own way back, to Pause or to school. Any other card waits for an answer
  if (app.screen && !app.paused) return app.screen.querySelector<HTMLElement>('button.back')?.click();
  if (app.screen) return app.show(null);
  if (fresh) app.steer.forget('Paused');
  const again = () => (app.show(null), togglePause(app, false));
  app.show(pauseScreen(app.controls.guide, () => padNews(app), () => app.show(null), () => app.front.how(again), () => app.front.crew(again), () => app.front.settings(again), () => leave(app), speaker(app), app.session?.world.room.practice ? () => callSomebody(app) : undefined)); // prettier-ignore
  app.paused = true;
}

/** Whose gamepad went away, for the pause screen. */
export function padNews(app: App): string {
  const people = app.session?.people ?? [];
  const gone = app.controls.lost().map((n) => (people[n] ?? n) + 1);
  return gone.length ? `Player ${gone.join(' and ')} lost a gamepad. Connect one to go on.` : '';
}
