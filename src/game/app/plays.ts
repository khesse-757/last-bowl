// Every way into a game, and from one scene into the next.
import { keyText } from '../../input/layouts';
import { HOG_AT } from '../../sim/scenes/truck';
import { FOE } from '../../sim/state';
import { ROOMS } from '../../sim/rooms';
import { seated, type Seat } from '../../ui/choices';
import { crowdSeats, fillCrowd } from '../crowd';
import { diplomas, ENDING, knowsWay, learnWay, saveStoryAt } from '../settings';
import { machineOf, type Machine } from '../machines';
import { drillPart } from '../../sim/scenes/courses';
import { holdSideways } from '../fullscreen';
import type { StinkPage } from '../../ui/stinkPages';
import { KNOWS } from '../../sim/scenes/finale';
import { enterRoom, startScene } from '../../sim/scenes';
import { Tally } from '../tally';
import { CHAPTERS, FIRST_SCENE, SCENE_ROOMS, SCHOOL } from '../../sim/scenes/rooms';
import { Session } from '../session';
import type { App } from './app';
import { lay } from './picture';
import { showStory } from './tellings';

/** You alone in the Back Room. */
export async function practice(app: App): Promise<void> {
  await playRoom(app, 0, [app.choices.seats[0]!]);
}

/** Six lessons, and dinner after them. Or from `part` on: what only he can do, or a drill. */
export async function learn(app: App, part = 0): Promise<void> {
  app.view.diplomas = diplomas();
  await playRoom(app, FIRST_SCENE + SCHOOL - 1, [app.choices.seats[0]!]);
  if (part && app.session) startScene(app.session.world, part);
}

export async function playMachine(app: App, m: Machine): Promise<void> {
  if (m.scene) await playScene(app, m.scene);
  else await playRoom(app, m.room ?? 2);
  app.machine = m;
}

/** From his page, straight to him. */
export async function face(app: App, { kind, scene, part }: StinkPage): Promise<void> {
  if (!scene) return learn(app, drillPart(kind));
  await playScene(app, scene);
  const w = app.session?.world;
  if (!w) return;
  const go = () => {
    startScene(w, part);
    // the Road Hog takes his time on the way to the truck. Not today
    if (kind === FOE.hog) w.run.partT = HOG_AT - 90;
  };
  app.clock.begin(scene, false, true);
  // Blue Moon keeps its own checkpoints
  if (scene < SCENE_ROOMS.length) app.meet = { w, scene, go };
  go();
}

/** Starts a scene, or somewhere in the middle of it. `telling`: it is the story, and the story goes on from here. */
export async function playScene(app: App, n: number, part = 0, telling = false): Promise<void> {
  await playRoom(app, FIRST_SCENE + n - 1);
  app.telling = telling;
  app.clock.begin(n, telling, part > 0);
  // dinner from the start: where he was stays his until the first level is done
  if (telling && n > 1) saveStoryAt(n);
  if (part && app.session) {
    startScene(app.session.world, part);
    app.view.camera.snap(app.session.world, app.view.view.width, app.view.raise);
  }
  if (n === 1 && app.session) showStory(app, app.session);
}

/** `crowd` skips every menu and goes straight into the fullest street there is. */
export async function play(app: App, crowd = false): Promise<void> {
  if (crowd) crowdSeats(app.choices);
  await playRoom(app, app.choices.room, undefined, crowd);
}

export async function playRoom(app: App, room: number, seats: readonly Seat[] = app.choices.seats, crowd = false): Promise<void> {
  app.machine = null;
  app.telling = false;
  await app.view.enter(ROOMS[room]?.place ?? ROOMS[room]?.name ?? 'street', ROOMS[room]?.scene);
  holdSideways(true);
  const seed = Math.floor(performance.now() * 1000) >>> 0;
  app.hud.clear();
  app.session = new Session(
    seed,
    room,
    seated(seats),
    app.tune,
    app.view,
    app.hud,
    app.synth,
    app.music,
    app.settings.spice,
    app.settings.aimHelp,
  );
  app.session.clock = app.clock;
  app.toldBest = app.hurry = false;
  app.toBeat = -1;
  app.controls.deal(app.session.people.length);
  lay(app);
  app.view.camera.snap(app.session.world, app.view.view.width, app.view.raise);
  seenIt(app.session, ROOMS[room]?.scene ?? 0);
  if (ROOMS[room]?.scene) app.session.opened();
  else if (!crowd)
    app.hud.say(ROOMS[room]?.title ?? '', keyText(app.controls.guide, 'Press {jump} again in the air, and then once more.'), 2.6);
  if (crowd) fillCrowd(app.session.world);
  app.show(null);
}

/** The same crew, with everything it has, in the next room. */
export async function goTo(app: App, s: Session, scene: number): Promise<void> {
  // the pictures take a moment to load, and this is asked again every frame until they are there
  app.moving = true;
  const at = FIRST_SCENE + scene - 1;
  const room = ROOMS[at];
  app.view.leave(s.world);
  await app.view.enter(room?.place ?? 'street', room?.scene).finally(() => (app.moving = false));
  if (app.session !== s) return;
  app.hud.clear();
  if (machineOf(scene) || CHAPTERS.some((c) => c.from === scene)) s.tally = new Tally();
  enterRoom(s.world, at);
  if (scene <= SCENE_ROOMS.length) app.clock.enter(scene);
  if (app.telling && scene <= SCENE_ROOMS.length) saveStoryAt(scene);
  app.evening?.went(s.world);
  seenIt(s, scene);
  app.hurry = false;
  app.view.camera.snap(s.world, app.view.view.width, app.view.raise);
  app.view.travel(s.world);
  app.show(null);
}

/** Between two scenes. Whoever has seen this way before may skip it. */
export function walk(app: App, s: Session, skip: boolean): void {
  const scene = s.world.room.scene ?? 0;
  app.skipButton.textContent = 'Skip';
  app.skipButton.hidden = !knowsWay(scene);
  if (!s.walk() && !(skip && knowsWay(scene))) return;
  app.skipButton.hidden = true;
  app.view.arrive();
  learnWay(scene);
  app.hud.walked = true;
  app.evening?.arrived();
  s.opened();
}

/** Whoever has seen the ending may skip its changes. */
export function seenIt(s: Session, scene: number): void {
  if (scene === SCENE_ROOMS.length && knowsWay(ENDING)) s.world.run.firsts |= 1 << KNOWS;
}
