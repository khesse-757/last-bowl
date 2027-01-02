import { canTouch } from '../input/glass';

type OldPage = Document & { webkitFullscreenElement?: Element | null };
type OldRoot = HTMLElement & { webkitRequestFullscreen?: () => void };
type Lockable = { lock?: (way: string) => Promise<void>; unlock?: () => void };

/** Also true when the game was opened from the home screen. */
export const isFull = (): boolean =>
  !!(document.fullscreenElement ?? (document as OldPage).webkitFullscreenElement) || matchMedia('(display-mode: fullscreen)').matches;

function lockSideways(): void {
  try {
    void (screen.orientation as Lockable | undefined)?.lock?.('landscape')?.catch(() => undefined);
  } catch {
    // the game turns itself instead
  }
}

/** A game holds the phone sideways. The menus let go of it, because they work both ways. */
export function holdSideways(on: boolean): void {
  if (!canTouch()) return;
  if (on) return void (isFull() && lockSideways());
  try {
    (screen.orientation as Lockable | undefined)?.unlock?.();
  } catch {
    // it was never locked
  }
}

/**
 * Fills a phone's screen, and holds it sideways for a game. Only works inside a tap. Browsers may refuse either one, and an
 * iPhone has neither, so nothing here may ever stop the game.
 */
export function fillScreen(sideways = false): void {
  if (!canTouch()) return;
  const then = () => (sideways ? lockSideways() : undefined);
  if (isFull()) return then();
  try {
    const page = document.documentElement as OldRoot;
    const asked: unknown = page.requestFullscreen ? page.requestFullscreen({ navigationUI: 'hide' }) : page.webkitRequestFullscreen?.();
    // phones only lock a screen that is already filled
    void Promise.resolve(asked).then(then, then);
  } catch {
    then();
  }
}
