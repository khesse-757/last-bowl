// Behind `?debug`: the scripts in `tools/` start games and put screens up from outside, with the same code the game uses.
import { drilled, gameOver, passed, showResults } from './after';
import type { App } from './app';
import { callSomebody, togglePause } from './pause';
import { goTo, learn, playMachine, playRoom, playScene, practice } from './plays';
import { applySettings } from './sound';
import { showPayoff } from './tellings';

const WAYS = { applySettings, callSomebody, drilled, gameOver, goTo, learn, passed, playMachine, playRoom, playScene, practice, showPayoff, showResults, togglePause }; // prettier-ignore

/** The app, with every way above as a method of its own. */
export function withWays(app: App): App {
  for (const [name, way] of Object.entries(WAYS))
    Object.defineProperty(app, name, { value: (...more: never[]) => (way as (a: App, ...rest: never[]) => unknown)(app, ...more) });
  return app;
}
