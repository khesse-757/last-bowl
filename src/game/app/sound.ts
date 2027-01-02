// Settings that take effect at once, the speaker button, and which song this moment wants.
import { loopOf } from '../../audio/loops';
import { comesNext, firstOf, HOME, ROOFS, scoreOf, isTold } from '../../audio/score';
import { BTN } from '../../sim/input';
import { saveSettings } from '../settings';
import { speakerButton } from '../../ui/speaker';
import { vibeCard } from '../../ui/vibePicker';
import { SCENE_ROOMS } from '../../sim/scenes/rooms';
import type { App } from './app';
import { placeTouch } from './picture';

export function applySettings(app: App): void {
  const { shake, reduceFlash, effects, farts, keys, music, sound } = app.settings;
  app.view.shakeScale = shake;
  app.view.cast.reduceFlash = reduceFlash;
  app.synth.volumes(effects, farts);
  app.synth.mute(!sound);
  app.music.loud = music;
  app.music.vibe = app.settings.vibe;
  app.controls.layout = keys;
  app.session?.aimHelp(app.settings.aimHelp);
  placeTouch(app);
}

/** On the main screen and in Pause: all sound off, or back to where the sliders are. */
export function speaker(app: App): HTMLElement {
  return speakerButton(
    () => app.settings.sound,
    () => {
      app.settings.sound = !app.settings.sound;
      applySettings(app);
      saveSettings(app.settings);
    },
    (done) =>
      vibeCard(
        app.settings.vibe,
        (vibe) => {
          // whoever picks music wants to hear it
          Object.assign(app.settings, { vibe, sound: true });
          applySettings(app);
          saveSettings(app.settings);
        },
        () => (app.music.enough(), done()),
      ),
  );
}

/** Every step, whatever is on the screen: which song this moment wants, and which one comes after it. */
export function listen(app: App): void {
  const w = app.session?.world;
  // behind a menu that somebody opened in the middle of a game
  app.music.low(!!w && !!app.screen && !app.again && !app.confirm);
  const story = !!app.confirm && app.confirmBy === BTN.skip;
  const between = !!app.view.travels && !app.view.halfway;
  app.music.hush(!!w && !app.atHome && (story || between || isTold(w)));
  if (!w) return app.music.play(app.front.inArcade ? ROOFS : HOME);
  if (app.atHome) return app.music.play(HOME, app.after <= SCENE_ROOMS.length ? firstOf(app.after) : null);
  // on the way to the next scene the new song starts halfway
  if (between) return;
  const cue = scoreOf(w);
  app.music.play(cue, comesNext(w, cue.place), loopOf(w));
}
