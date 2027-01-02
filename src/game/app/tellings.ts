// The drawn pictures, before and after.
import { BTN } from '../../sim/input';
import { ENDING, learnWay, saveStoryAt } from '../settings';
import { onSecondFinger } from '../page';
import { PAYOFF, storyScreen } from '../../ui/story';
import { payoffCue, storyCue } from '../../audio/stings';
import { toFight } from '../../sim/scenes/booth';
import { Session } from '../session';
import type { App } from './app';

/** Two drawn pictures, then dinner. Skip goes straight to the fight. */
export function showStory(app: App, s: Session): void {
  const story = storyScreen(
    (shot, beat) => {
      app.music.duck(0.6, 1.2);
      storyCue(app.synth, shot, beat);
    },
    (skipped) => {
      if (app.session !== s) return;
      app.confirm = null;
      if (skipped) toFight(s.world);
      app.show(null);
      app.evening?.show(null);
      s.opened();
    },
    undefined,
    askSkip(app),
  );
  app.stories = story;
  app.show(story.root);
  onSecondFinger(story.button, askSkip(app) ?? story.skip);
  app.waited = 0;
  app.confirm = askSkip(app) ?? story.skip;
  app.confirmBy = BTN.skip;
}

/** Dinner, at last, and somebody across the water. */
export function showPayoff(app: App, s: Session, then: () => void): void {
  learnWay(ENDING);
  if (app.telling) saveStoryAt(0);
  const story = storyScreen(
    (shot, beat) => {
      app.music.duck(0.6, 1.2);
      payoffCue(app.synth, shot, beat);
    },
    () => {
      if (app.session !== s) return;
      app.confirm = null;
      then();
    },
    PAYOFF,
    askSkip(app),
  );
  app.stories = story;
  app.show(story.root);
  onSecondFinger(story.button, askSkip(app) ?? story.skip);
  app.waited = 0;
  app.confirm = askSkip(app) ?? story.skip;
  app.confirmBy = BTN.skip;
}

export function askSkip(app: App): (() => void) | undefined {
  const { evening } = app;
  return evening ? () => evening.skip() : undefined;
}
