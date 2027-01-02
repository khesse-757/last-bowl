// Every menu asks for what it needs here.
import { saveSettings } from '../settings';
import type { House } from '../front';
import { drillPart, heroPart } from '../../sim/scenes/courses';
import { holdSideways } from '../fullscreen';
import type { App } from './app';
import { lay } from './picture';
import { applySettings, speaker } from './sound';
import { practice, learn, playMachine, face, playScene } from './plays';
import { together } from './table';

/** What the menus may do with the app. */
export function house(app: App): House {
  const { view, settings, choices, tune, controls } = app;
  return {
    sheets: view.sheets,
    guide: controls.guide,
    tune,
    settings,
    choices,
    rates: app.link.has('scenes'),
    show: (screen) => app.show(screen),
    clear: async () => {
      app.session = app.table = app.machine = null;
      app.telling = false;
      app.hud.clear();
      holdSideways(settings.sideways);
      await view.enter('menu');
      lay(app);
    },
    whole: () => view.whole,
    ready: () => view.ready(),
    speaker: () => speaker(app),
    changed: (key) => {
      applySettings(app);
      saveSettings(settings);
      if (key === 'sideways') {
        holdSideways(settings.sideways || !!app.session);
        lay(app);
      }
      if (key === 'farts') app.synth.fart(choices.seats[0]?.hero ?? 0);
      if (key === 'effects') app.synth.tone({ from: 440, seconds: 0.1 });
      if (key === 'music') app.music.sample();
    },
    enough: () => app.music.enough(),
    story: (scene, part) => void playScene(app, scene, part, !app.link.has('scenes')),
    level: (scene, part) => void playScene(app, scene, part),
    machine: (m) => void playMachine(app, m),
    practice: () => void practice(app),
    learn: () => void learn(app),
    tricks: () => void learn(app, heroPart(app.choices.seats[0]!.hero)),
    drill: (kind) => void learn(app, drillPart(kind)),
    face: (page) => void face(app, page),
    together: () => void together(app),
    playing: () => {
      const w = app.session?.world;
      return w ? { hero: w.heroes[w.me]?.kind ?? 0, practice: w.room.practice } : null;
    },
  };
}
