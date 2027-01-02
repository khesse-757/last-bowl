import { Bot } from '../../src/bot/bot';
import { DEFAULTS } from '../../src/game/settings';
import { arrange } from '../../src/input/touch';
import { Camera } from '../../src/render/camera';
import type { GameView } from '../../src/render/gameView';
import { fitView, type View } from '../../src/render/view';
import { tryAgain } from '../../src/sim/bowls';
import type { Inputs } from '../../src/sim/input';
import { startScene } from '../../src/sim/scenes';
import { canSkipDinner } from '../../src/sim/scenes/booth';
import { canSkip } from '../../src/sim/scenes/finale';
import { PHASE } from '../../src/sim/state';
import { defaultTuning } from '../../src/sim/tuning';
import { World } from '../../src/sim/world';
import { meets, type Piece } from '../../src/ui/desk';
import { Hud } from '../../src/ui/hud';
import { ears } from '../../src/ui/text';

/** A canvas that does nothing. What counts is what the desk gave away, and what was really written, and where. */
(globalThis as Record<string, unknown>).document = {
  createElement: () => {
    const canvas: Record<string, unknown> = { width: 300, height: 150, style: {}, className: '' };
    const g = new Proxy({ globalAlpha: 1, canvas } as Record<string, unknown>, {
      get: (o, key) => (key in o ? o[key as string] : () => undefined),
      set: (o, key, v) => ((o[key as string] = v), true),
    });
    canvas.getContext = () => g;
    return canvas;
  },
};
const clip = { frames: [0], ms: [100] };
const sheet = { info: { w: 24, h: 24, footX: 12, footY: 24, clips: new Proxy({}, { get: () => clip }) }, color: [] };
const sheets = new Proxy({}, { get: () => sheet });

/** The sizes the picture comes in: a phone on its side, a very small one, a narrow window and a wide one. */
export const SCREENS = [
  { name: 'phone 844x390', css: [844, 390], touch: true, notch: 47 },
  { name: 'phone 568x320', css: [568, 320], touch: true, notch: 0 },
  { name: 'desktop 1024x768', css: [1024, 768], touch: false, notch: 0 },
  { name: 'desktop 1920x1080', css: [1920, 1080], touch: false, notch: 0 },
] as const;

interface Word {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** What lies on a plate of its own, where words keep six pixels to each side. */
const PLATES = ['job', 'board', 'list', 'words'];

class Screen {
  readonly hud: Hud;
  private readonly camera = new Camera();
  private readonly view: View;
  private readonly raise: number;
  private readonly fixed: Piece[];
  private readonly skip: Piece;

  constructor(readonly at: (typeof SCREENS)[number]) {
    const [cw, ch] = at.css;
    this.view = fitView(cw, ch, at.touch ? 3 : 1);
    this.raise = at.touch ? (ch < 340 ? 82 : 46) : 0;
    const { scale, resolution, x, y } = this.view;
    const shown = { view: this.view, camera: this.camera, raise: this.raise, sheets, travels: false };
    this.hud = new Hud(shown as unknown as GameView, { device: at.touch ? 'touch' : 'keys', layout: 'arrows' } as never);
    this.hud.resize();
    const world = (css: number, bar: number) => Math.max(0, Math.ceil((css * resolution - bar) / scale));
    this.hud.inset = { left: world(at.notch, x), right: world(at.notch, x), top: 0 };
    const box = (id: string, l: number, t: number, w: number, h: number): Piece => ({
      id, x: Math.floor((l * resolution - x) / scale), y: Math.floor((t * resolution - y) / scale), w: Math.ceil((w * resolution) / scale), h: Math.ceil((h * resolution) / scale),
    }); // prettier-ignore
    this.fixed = [box('pause', cw - Math.max(8, at.notch) - 44, 6, 44, 38)];
    if (at.touch)
      for (const p of arrange(cw, ch, { left: at.notch, right: at.notch, bottom: 0 }, DEFAULTS).pads)
        this.fixed.push(box('pad', p.x - p.r, p.y - p.r, p.r * 2, p.r * 2));
    this.skip = box('skip', cw - Math.max(8, at.notch) - 72, ch / 2 - 16, 72, 46);
  }
  snap(w: World): void {
    this.camera.snap(w, this.view.width, this.raise);
  }
  step(w: World, skips: boolean, first: boolean): string[] {
    const { hud } = this;
    hud.taken = skips ? [...this.fixed, this.skip] : this.fixed;
    hud.times = (w.room.scene ?? 99) < 9 ? { level: '12:34.5', all: '1:23:45', best: '', ahead: false } : null;
    for (const e of w.events) hud.on(e, w);
    if (first) this.snap(w);
    this.camera.follow(w, this.view.width, this.raise);
    hud.step(w);
    const words: Word[] = [];
    ears.hear = (text, x, y, wide, h, alpha) => alpha > 0.05 && words.push({ text, x, y, w: wide, h });
    hud.draw(w);
    ears.hear = null;
    return faults(words, hud.desk.pieces, this.view.width);
  }
}

const inside = (a: Word, p: Piece, pad: number): boolean =>
  a.x >= p.x + pad && a.x + a.w <= p.x + p.w - pad && a.y >= p.y && a.y + a.h <= p.y + p.h;
/** Numbers that run change all the time, and one line in the list is enough. */
const plain = (text: string): string => text.replace(/\d+/g, '#');

export function faults(words: readonly Word[], pieces: readonly Piece[], width: number): string[] {
  const out: string[] = [];
  pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => meets(a, b) && !(a.id === 'pad' && b.id === 'pad') && out.push(`${a.id} lies on ${b.id}`))); // prettier-ignore
  words.forEach((a, i) => {
    if (a.x < 0 || a.x + a.w > width || a.y < 0 || a.y + a.h > 270) out.push(`"${plain(a.text)}" leaves the screen`);
    for (const p of pieces)
      if (meets(a, p) && !inside(a, p, PLATES.includes(p.id) ? 6 : 0)) out.push(`"${plain(a.text)}" leaves or covers ${p.id}`);
    for (const b of words.slice(i + 1)) if (a.text !== b.text && meets(a, b)) out.push(`"${plain(a.text)}" lies on "${plain(b.text)}"`);
  });
  return out;
}

export interface Plan {
  room: number;
  crew: readonly number[];
  part?: number;
  seconds: number;
  /** Everybody has a screen of his own, and this is the first one's. */
  online?: boolean;
  /** Somebody who does what the board says, or nobody. */
  hands?: (w: World) => number;
  spice?: number;
}

/** Robots play, and after every step every screen is drawn and measured. Gives back what was wrong, and how often. */
export function watch(plan: Plan): { found: Map<string, number>; steps: number; words: number } {
  const w = new World(5, plan.room, plan.crew, defaultTuning());
  if (plan.part) startScene(w, plan.part);
  if (plan.online) w.mine = 1;
  w.run.spice = plan.spice ?? 1;
  const bots = plan.crew.map((_, i) => new Bot(i, 11 + i * 101));
  const screens = SCREENS.map((s) => new Screen(s));
  const found = new Map<string, number>();
  let steps = 0;
  const look = (first: boolean) => {
    const skips = canSkipDinner(w) || canSkip(w);
    for (const s of screens)
      for (const f of s.step(w, skips, first)) {
        const key = `${s.at.name}: ${f}`;
        found.set(key, (found.get(key) ?? 0) + 1);
      }
    steps++;
  };
  look(true);
  for (let n = 0; n < plan.seconds * 60; n++) {
    w.step((plan.hands ? [plan.hands(w), 0, 0, 0] : [0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0)) as unknown as Inputs);
    look(false);
    if (w.run.phase === PHASE.over && w.run.t > 50) tryAgain(w);
    if (w.run.phase === PHASE.done && w.run.t > 400) break;
  }
  return { found, steps, words: 0 };
}
