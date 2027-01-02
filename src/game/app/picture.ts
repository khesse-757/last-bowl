// How the game lies on the page: size, turn, and where the thumbs are.
import { canTouch, glass } from '../../input/glass';
import { fitPage, safeArea } from '../page';
import type { App } from './app';

const TOUCH_RAISE = 46;
/** The booth sits above the lobby, so everybody can see who came. */
const BOOTH_RAISE = { tall: 62, low: 92 } as const;
/** A bit more on very short screens, where the Special button would sit on the lane. */
const SHORT_RAISE = 82;

export function placeTouch(app: App): void {
  app.controls.touch.place(glass.width, glass.height, safeArea(app.probe), app.settings, app.hud.portrait());
}

/** The page changed: a toolbar slid away, or the phone was turned. Play goes on. */
export function reshape(app: App): void {
  if (!fit(app)) return;
  // a thumb that was down is now somewhere else
  app.controls.touch.clear();
  resize(app);
}

/** Only a game asks for a turned phone. Every menu is made for both ways. */
export function fit(app: App): boolean {
  app.root.classList.toggle('playing', !!app.session || !!app.table);
  return fitPage(app.root, app.probe, !!app.session);
}

export function lay(app: App): void {
  fit(app);
  resize(app);
}

export function resize(app: App): void {
  app.view.resize(glass.width, glass.height);
  app.view.raise =
    app.session && canTouch()
      ? glass.height < 340
        ? SHORT_RAISE
        : TOUCH_RAISE
      : app.table
        ? glass.height < 460
          ? BOOTH_RAISE.low
          : BOOTH_RAISE.tall
        : 0;
  app.hud.resize();
  const { x, y, scale, resolution } = app.view.view;
  const inset = safeArea(app.probe);
  const world = (css: number, bar: number) => Math.max(0, Math.ceil((css * resolution - bar) / scale));
  app.hud.inset = { left: world(inset.left, x), right: world(inset.right, x), top: world(inset.top, y) };
  placeTouch(app);
  app.view.camera.snap(app.session?.world ?? app.table ?? app.title, app.view.view.width, app.view.raise);
}

export function draw(app: App): void {
  if (app.session) app.session.draw();
  else app.view.draw(app.table ?? app.title);
}
