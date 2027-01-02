// Playing together: the way in, and what an evening may do with the app.
import { tryAgain } from '../../sim/bowls';
import { BTN } from '../../sim/input';
import { HERO, PHASE } from '../../sim/state';
import { ROOMS } from '../../sim/rooms';
import { el } from '../../ui/dom';
import { loadWaves, saveWave } from '../settings';
import { MACHINES } from '../machines';
import type { Results } from '../scored';
import { holdSideways } from '../fullscreen';
import { connectionScreen } from '../../ui/connection';
import { overScreen } from '../../ui/over';
import { startScene } from '../../sim/scenes';
import { bestFor, crewOf } from '../waves';
import { FIRST_SCENE, SCENE_ROOMS } from '../../sim/scenes/rooms';
import { Session, type NetGame } from '../session';
import type { Stage } from '../eveningParts';
import type { Show } from '../../net/talk';
import { sitDown } from '../sitDown';
import { wordScreen } from '../../ui/together';
import type { Evening } from '../evening';
import type { App } from './app';
import { lay } from './picture';
import { seenIt } from './plays';
import { showStory, showPayoff } from './tellings';
import { results } from './after';

export async function together(app: App, code?: string): Promise<void> {
  app.session = null;
  app.hud.clear();
  app.show(el('section', 'screen shade', '', el('p', 'note', 'One moment')));
  let evening: Evening;
  try {
    const { Evening } = await import('../evening');
    evening = app.evening = new Evening(stage(app));
    addEventListener('pagehide', () => evening.closing(), { once: true });
  } catch {
    // no internet, or a newer version is online and this one's files are gone
    return app.show(wordScreen('That did not load', 'Check your internet, then open the page again.', [{ text: 'Refresh', go: () => location.reload() }])); // prettier-ignore
  }
  if (code) return void evening.joinIt(code);
  evening.menu();
}

/** What an evening may do with the app. */
export function stage(app: App): Stage {
  return {
    sheets: app.view.sheets,
    show: (screen) => app.show(screen),
    veil: (screen) => {
      app.veil?.remove();
      app.veil = screen;
      if (screen) app.root.append(screen);
      if (screen) app.steer.arrive(true);
    },
    title: () => {
      app.evening = null;
      app.line?.remove();
      app.line = null;
      void app.front.title();
    },
    secret: (what) => {
      app.evening = null;
      if (what.kind === 'survival') app.front.machine(MACHINES[0]!);
      else void app.front.levels();
    },
    booth: async (world) => {
      app.session = null;
      app.table = world;
      app.hud.clear();
      holdSideways(app.settings.sideways);
      await app.view.enter(ROOMS[FIRST_SCENE]?.place ?? 'kitchen', 1);
      lay(app);
    },
    play: async (net, room, part, crew, made) => {
      app.after = 0;
      const at = ROOMS[room];
      const seed = Math.floor(performance.now() * 1000) >>> 0;
      const s = new Session(seed, room, crew, app.tune, app.view, app.hud, app.synth, app.music, crew.spice, app.settings.aimHelp, { ...net, world: crew.from }); // prettier-ignore
      // the game of a host who is gone goes on right where it was, unless the last bowl was gone already
      if (crew.from && s.world.run.phase === PHASE.over) tryAgain(s.world);
      else if (part) startScene(s.world, part);
      app.clock.begin(at?.scene ?? 1, false, part > 0 || !!crew.from);
      made(s.world);
      await app.view.enter(at?.place ?? at?.name ?? 'street', at?.scene);
      // he left while it was loading
      if (!app.evening || app.evening.host !== net.host) return;
      begin(app, s);
      seenIt(s, at?.scene ?? 0);
    },
    follow: (net, room, how) => follow(app, net, room, how),
    present: (show) => present(app, show),
    skipped: () => skipped(app),
    again: () => {
      const s = app.session;
      if (!s || s.world.run.phase !== PHASE.over) return;
      tryAgain(s.world);
      app.evening?.show(null);
      app.toldBest = false;
      app.toBeat = -1;
      app.show(null);
    },
    arrives: (seat, hero) => {
      const w = app.session?.world;
      if (w) sitDown(w, seat, hero);
    },
    best: (wave, crew) => {
      if (saveWave(wave, crew)) app.hud.big.record(`Wave ${wave}`);
    },
    note: (text) => app.session && app.hud.say('', text, 2.4, '#8affb0', true),
    sound: (what, hero) => (what === 'farts' ? app.synth.fart(hero) : sits(app, hero)),
    settings: (back) => app.front.settings(back),
    test: (back) => app.show(connectionScreen(() => import('../../net/checkup').then(({ checkup }) => checkup()), back)),
    hero: () => app.choices.seats[0]?.hero ?? HERO.jarl,
  };
}

/** A cushion, and something only he sounds like. */
export function sits(app: App, hero: number): void {
  app.synth.hiss({ from: 700, to: 160, seconds: 0.12, gain: 0.3 });
  app.synth.fart(hero, 0.8);
}

export function begin(app: App, s: Session): void {
  app.table = null;
  app.hud.clear();
  app.session = s;
  s.clock = app.clock;
  app.toldBest = app.hurry = false;
  app.toBeat = -1;
  app.controls.deal(s.people.length);
  holdSideways(true);
  app.show(null);
  lay(app);
  if (s.world.room.scene) s.opened();
}

/** A guest goes where the host is, and waits at the door until he has seen it once. */
export async function follow(app: App, net: NetGame, room: number, how: 'new' | 'walk'): Promise<void> {
  const at = ROOMS[room];
  const old = how === 'walk' ? app.session : null;
  if (old) app.view.leave(old.world);
  await app.view.enter(at?.place ?? at?.name ?? 'street', at?.scene);
  // the host may be somewhere else by now, or back at the table
  const stale = () => !app.evening || !net.guest || app.evening.net.guest !== net.guest;
  while (!stale() && !net.guest?.last) await new Promise((go) => setTimeout(go, 30));
  if (stale()) return;
  net.guest?.wait();
  // his own clock, next to the one of the host. Whoever comes late has no total
  if (!old) app.clock.begin(at?.scene ?? 1, false, (net.guest?.last?.tick ?? 0) > 600);
  else if ((at?.scene ?? 99) <= SCENE_ROOMS.length) app.clock.enter(at?.scene ?? 1);
  if (!old) return begin(app, new Session(0, room, { heroes: [], robots: [] }, app.tune, app.view, app.hud, app.synth, app.music, 1, true, net)); // prettier-ignore
  old.follow(net);
  app.hud.clear();
  app.view.camera.snap(old.world, app.view.view.width, app.view.raise);
  app.view.travel(old.world);
  app.show(null);
}

/** The host put a picture up. */
export function present(app: App, show: Show): void {
  const s = app.session;
  if (!s) return;
  if (show.what === 'over') return overTogether(app, false);
  if (show.what === 'results') return results(app, show.data as Results, [], [{ text: 'Leave', go: () => app.evening?.leave() }]);
  if (show.what === 'story') showStory(app, s);
  else showPayoff(app, s, () => undefined);
}

/** No bowls left. The game behind it waits for one press, whoever it comes from. */
export function overTogether(app: App, host: boolean): void {
  const s = app.session;
  if (!s || !app.evening) return;
  if (host) app.evening.show('over');
  app.waited = 0;
  app.again = () => app.evening?.again();
  const waves = loadWaves();
  app.show(overScreen(s.world, app.view.sheets, { best: bestFor(waves, crewOf(s.world)), ever: waves.all, fresh: app.toldBest }, () => app.evening?.again(), () => (host ? app.evening?.home() : app.evening?.leave()))); // prettier-ignore
}

/** Everybody has pressed Skip. */
export function skipped(app: App): void {
  const s = app.session;
  if (!s) return;
  if (app.confirm && app.confirmBy === BTN.skip) app.stories?.skip();
  else if (app.evening?.host) app.skips = true;
}
