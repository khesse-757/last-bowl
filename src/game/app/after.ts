// What comes after a game: results, diplomas, no bowls left.
import { PARTNERS } from '../../sim/training';
import { tryAgain } from '../../sim/bowls';
import { BTN } from '../../sim/input';
import { saveBelt, saveDiploma, storyAt, loadWaves } from '../settings';
import { machineOf } from '../machines';
import { bestDrill, drillMedal, saveDrill, secondsText } from '../drills';
import { FOE_NAMES } from '../../ui/foes';
import { drillPart, DRILL_AT, HERO_AT } from '../../sim/scenes/courses';
import { clocksOf, saveTimes } from '../clock';
import { levelName } from '../../ui/sceneSelect';
import { scored, type Results } from '../scored';
import { saveScore } from '../scores';
import { storyCue } from '../../audio/stings';
import { overScreen } from '../../ui/over';
import { ratingScreen } from '../../ui/rating';
import { resultsScreen, type ResultParts } from '../../ui/results';
import { bestFor, crewOf } from '../waves';
import { beltScreen, diplomaScreen } from '../../ui/diploma';
import { CHAPTERS, FRESH, SCENE_ROOMS, STORM } from '../../sim/scenes/rooms';
import { Session } from '../session';
import type { App } from './app';
import { learn, playMachine, playScene, goTo } from './plays';
import { showPayoff } from './tellings';

/** A course is over. Which one it was says where it began. */
export function passed(app: App, s: Session, hero: number): void {
  const { mark, c } = s.world.run;
  if (mark >= DRILL_AT) return drilled(app, s, mark - DRILL_AT, c);
  const back = () => void app.front.training();
  if (mark >= HERO_AT) {
    saveBelt(hero);
    storyCue(app.synth, 4, 2);
    return app.show(beltScreen(app.view.sheets, hero, { drills: () => void app.front.drills(), menu: () => void app.front.play(), back }));
  }
  saveDiploma(hero);
  storyCue(app.synth, 4, 2);
  const at = storyAt();
  const ways = {
    dinner: () => void playScene(app, 1, 0, true),
    goOn: at > 1 ? { text: `Continue: ${levelName(at)}`, go: () => void playScene(app, at, 0, true) } : undefined,
    menu: () => void app.front.play(),
    back,
  };
  app.show(diplomaScreen(app.view.sheets, hero, ways));
}

/** One round is over: how fast, what it earned, and straight into the next one. */
export function drilled(app: App, s: Session, n: number, steps: number): void {
  const kind = PARTNERS[n] ?? PARTNERS[0];
  const fresh = saveDrill(kind, steps);
  const after = PARTNERS[(n + 1) % PARTNERS.length] ?? kind;
  const words = {
    title: FOE_NAMES[kind] ?? '',
    small: `Best: ${secondsText(bestDrill(kind))}`,
    big: secondsText(steps),
    medal: drillMedal(kind, steps),
    crew: s.members,
  };
  results(
    app,
    words,
    [
      { text: 'Again', go: () => void learn(app, drillPart(kind)) },
      { text: 'Next one', go: () => void learn(app, drillPart(after)) },
      { text: 'All drills', go: () => void app.front.drills() },
    ],
    [],
    fresh,
  );
}

/** The scene is over and the picture is shut: how was it, and on, or first the results of a chapter. */
export function sceneDone(app: App): void {
  const s = app.session;
  const scene = s?.world.room.scene;
  if (!s || !scene || app.moving || app.screen) return;
  if (machineOf(scene)) return showResults(app, s, app.after, scene);
  app.clock.keep(app.telling);
  const chapter = CHAPTERS.find((c) => c.to === scene);
  const results = () => showResults(app, s, scene + 1);
  const on = () =>
    scene === SCENE_ROOMS.length
      ? (app.evening?.show('payoff'), showPayoff(app, s, results))
      : chapter
        ? results()
        : void goTo(app, s, scene + 1);
  // the real game never stops to ask: the crew runs right on into the next place
  if (!app.link.has('scenes') || app.evening) return on();
  app.show(ratingScreen(scene, s.crew, scene === SCENE_ROOMS.length, on));
}

export function leave(app: App): void {
  if (app.evening) return app.evening.home();
  app.front.home();
}

/** `next` is the scene that comes after it. A bonus room has the same screen, and the story goes on where it was. */
export function showResults(app: App, s: Session, next: number, bonus = 0): void {
  app.after = next;
  const n = CHAPTERS.findIndex((c) => c.to === next - 1);
  const chapter = CHAPTERS[n];
  const last = next > SCENE_ROOMS.length;
  const again = () => void (bonus ? goTo(app, s, bonus) : playScene(app, chapter?.from ?? 1, 0, app.telling));
  const w = s.world;
  const words = {
    title: bonus ? '' : (chapter?.name ?? ''),
    small: last ? 'The end. For now.' : `Chapter ${n + 1} of ${CHAPTERS.length}`,
    crew: s.members,
    ...(bonus ? scored(machineOf(bonus)!, w) : { times: app.clock.times(chapter?.from ?? 1, chapter?.to ?? 8, s.members.length) }),
  };
  app.evening?.show('results', words);
  const { machine } = app;
  if (bonus && machine)
    return results(app, words, [
      { text: 'Again', go: () => void playMachine(app, machine) },
      { text: 'Other machines', go: () => void app.front.arcade() },
    ]);
  // ordered at the booth and not after a chapter
  if (bonus && app.evening && !next)
    return results(app, words, [
      { text: 'Again', go: again },
      { text: 'To the booth', go: () => app.evening?.home() },
    ]);
  results(app, words, [
    { text: last ? 'Done' : 'Next', go: () => void (last ? leave(app) : goTo(app, s, next)) },
    ...(app.evening ? [{ text: 'To the booth', go: () => app.evening?.home() }] : [{ text: 'Play again', go: again }]),
    ...(bonus
      ? []
      : [
          { text: 'Sock Storm', go: () => void goTo(app, s, STORM) },
          { text: 'Clear the Air', go: () => void goTo(app, s, FRESH) },
        ]),
  ]);
}

/** The same numbers and the same awards on every device. Only the host has ways on. */
export function results(app: App, words: Results, ways: ResultParts['ways'], aside: ResultParts['ways'] = [], faster = false): void {
  // every device keeps its own list
  const fresh = faster || (!!words.machine && saveScore(words.machine, words.score ?? 0, words.crew.map((c) => c.kind))); // prettier-ignore
  const records = words.times ? saveTimes(words.times) : [];
  if (fresh || records.length) storyCue(app.synth, 4, 2);
  const { root, press } = resultsScreen({
    ...words,
    fresh,
    clocks: words.times ? clocksOf(words.times, records) : undefined,
    sheets: app.view.sheets,
    tick: () => app.synth.tone({ wave: 'triangle', from: 660, to: 880, seconds: 0.06, gain: 0.2 }),
    ways,
    aside,
  });
  app.show(root);
  app.atHome = true;
  app.waited = 0;
  app.confirm = press;
  app.confirmBy = ~(BTN.left | BTN.right | BTN.down);
  app.controls.enable(true);
}

/** No bowls left. */
export function gameOver(app: App): void {
  const s = app.session;
  if (!s) return;
  const again = () => {
    tryAgain(s.world);
    // from a page about a boss it is always him
    if (app.meet?.w === s.world && app.meet.scene === s.world.room.scene) app.meet.go();
    s.opened();
    app.view.camera.snap(s.world, app.view.view.width, app.view.raise);
    app.toldBest = false;
    app.toBeat = -1;
    app.show(null);
  };
  app.waited = 0;
  app.again = again;
  app.show(
    overScreen(
      s.world,
      app.view.sheets,
      { best: bestFor(loadWaves(), crewOf(s.world)), ever: loadWaves().all, fresh: app.toldBest },
      again,
      () => leave(app),
    ),
  );
}
