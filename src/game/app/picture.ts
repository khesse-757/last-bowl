// How the game lies on the page: size, turn, and where the thumbs are.
import { canTouch, glass } from '../../input/glass';
import { LAMP } from '../../ui/start';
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

/** After the first tap everything lies on its side and stays that way, unless somebody wants menus that turn with the phone. */
export const sideways = (app: App): boolean => !!app.session || (app.begun && app.settings.sideways);

export function fit(app: App): boolean {
  app.root.classList.toggle('playing', !!app.session || !!app.table);
  return fitPage(app.root, app.probe, sideways(app));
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
  // where the lantern of the shop hangs on the page
  const page = (at: number, bar: number) => `${Math.round((at * scale + bar) / resolution)}px`;
  app.root.style.setProperty('--lamp-x', page(LAMP.x - app.view.camera.x, x));
  app.root.style.setProperty('--lamp-y', page(LAMP.y, y));
  app.root.style.setProperty('--lamp', `${scale / resolution}px`);
}

/** Where the page puts its own buttons over the picture, in world pixels. They move when the page does, and come and go in a game. */
function takes(app: App): void {
  const { x, y, scale, resolution } = app.view.view;
  const pads = app.controls.touch.root.classList.contains('on') ? [...app.controls.touch.root.querySelectorAll<HTMLElement>('.pad')] : [];
  const all = [app.pauseButton, app.skipButton, app.caller, ...pads].filter((o): o is HTMLElement => !!o && !o.hidden);
  const look = `${app.root.dataset.look} ${scale} ${all.map((o) => o.className + o.textContent + o.style.cssText).join()}`;
  if (look === app.takes) return;
  app.takes = look;
  const world = (css: number, bar: number) => (css * resolution - bar) / scale;
  app.hud.taken = all.map((o) => {
    // one of them stands in the middle by a transform, and nobody asks a turned page for its rectangles
    const left = o === app.caller ? o.offsetLeft - o.offsetWidth / 2 : o.offsetLeft;
    const box = { x: Math.floor(world(left, x)), y: Math.floor(world(o.offsetTop, y)) };
    return {
      id: o.className,
      ...box,
      w: Math.ceil((o.offsetWidth * resolution) / scale),
      h: Math.ceil((o.offsetHeight * resolution) / scale),
    };
  });
}

export function draw(app: App): void {
  if (app.session) takes(app);
  if (app.session) app.session.draw();
  else app.view.draw(app.table ?? app.title);
}
