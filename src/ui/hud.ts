import { keyFor, type Guide } from '../input/layouts';
import type { GameView } from '../render/gameView';
import { lastCall } from '../sim/scenes/blue/last';
import { STEP } from '../sim/scenes/finale';
import { taleOf } from '../sim/scenes/tales';
import { PHASE, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { BigShow } from './bigShow';
import { BowlShow, LIVES_WIDE } from './bowls';
import { covers, livesAt, moonIsHere, VEIL, type Screen } from './clear';
import { Desk, type Piece } from './desk';
import { Dice } from './dice';
import { farFriends } from './farFriends';
import { saysFor, says } from './hudSays';
import { boss, clock, moonRow, type Times, type Top } from './hudTop';
import { labels, warnings } from './hudWorld';
import { JobLine } from './jobLine';
import { lastLine } from './lastLine';
import { barArrow, lessonBoard } from './lessonBoard';
import { machineTop } from './machineTop';
import { moonParts } from './moonParts';
import { MoonTalk, strip } from './moonTalk';
import { Painter } from './painter';
import { cardAt, cardBox, playerCard } from './playerCard';
import { Queue, RANK } from './queue';
import { Teacher } from './teacher';
import { drawText } from './text';
import { speak } from './voice';
import { Wipe } from './wipe';
import { Words } from './words';

/** Meters and messages, drawn over the finished picture on the same pixel grid. Every one of them asks the desk for its place. */
export class Hud {
  readonly canvas = document.createElement('canvas');
  readonly desk = new Desk();
  private readonly g: CanvasRenderingContext2D;
  private readonly paint: Painter;
  private readonly dice = new Dice();
  private readonly words = new Words();
  private readonly job = new JobLine();
  private readonly teacher: Teacher;
  private readonly bowls: BowlShow;
  /** One big thing at a time, and one small line at a time. */
  private readonly loud = new Queue();
  private readonly quiet = new Queue();
  readonly wipe = new Wipe();
  /** The crew came here on foot, so there is no curtain to open. */
  walked = false;
  readonly big = new BigShow();
  private readonly moon = new MoonTalk();
  /** Screen edges to keep clear, in world pixels. */
  inset = { left: 0, right: 0, top: 0 };
  /** What the page puts over the picture: the pause button, and the buttons under a thumb. In world pixels. */
  taken: readonly Piece[] = [];
  /** The time of this level, and of the story so far. */
  times: Times | null = null;
  /** The lives stay small for a moment, so they never flicker between two sizes. */
  private small = 0;
  /** Room for the pause button, which does not shrink with the picture. */
  private corner = 54;

  constructor(
    private readonly view: GameView,
    private readonly guide: Guide,
  ) {
    this.teacher = new Teacher(guide, (text, small, seconds, color) => this.say(text, small, seconds, color, true));
    this.canvas.className = 'hud';
    this.g = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    this.paint = new Painter(this.g, view);
    this.bowls = new BowlShow(this.paint, view);
  }

  resize(): void {
    const { width, scale, resolution, x, y } = this.view.view;
    this.canvas.width = width;
    this.canvas.height = 270;
    const css = scale / resolution;
    this.corner = Math.max(54, Math.ceil(66 / css));
    this.canvas.style.cssText = `left:${x / resolution}px;top:${y / resolution}px;width:${width * css}px;height:${270 * css}px`;
  }

  /** Middle of your own portrait, in page pixels. */
  portrait(): { x: number; y: number } {
    const { scale, resolution, x, y } = this.view.view;
    const page = (world: number, bar: number) => (world * scale + bar) / resolution;
    return { x: page(this.inset.left + 18, x), y: page(this.inset.top + 18, y) };
  }

  clear(): void {
    for (const o of [this.dice, this.words, this.job, this.teacher, this.bowls, this.big, this.moon, this.loud, this.quiet]) o.clear();
    this.small = 0;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  say(text: string, small = '', seconds = 1.5, color = '#ffd34d', solid = false, scale = 2): void {
    (text ? this.loud : this.quiet).say(says(text, small, seconds, RANK.hint, color, solid, scale));
  }
  /** Nobody says anything any more. */
  private hush(): void {
    this.loud.clear();
    this.quiet.clear();
  }

  on(e: SimEvent, w: World): void {
    this.teacher.on(e, w);
    this.bowls.on(e);
    this.words.on(e);
    this.big.on(e);
    this.moon.on(e);
    if (e.type === 'roll') return this.dice.add(e);
    if (e.type === 'sign' && w.run.part === STEP.stand) return this.hush();
    if (e.type === 'scene') {
      this.hush();
      if (!this.view.travels && !this.walked) this.wipe.begin();
      this.walked = false;
    }
    const s = saysFor(e, w, this.guide, this.view.raise > 0);
    if (s) (s.text ? this.loud : this.quiet).say(s);
  }

  step(w: World): void {
    if (this.small) this.small--;
    for (const o of [this.moon, this.bowls, this.words, this.dice, this.teacher, this.big]) o.step();
    this.job.step(w);
    // the whole picture is the eye here
    if (w.room.scene === 8 && (w.run.part === STEP.leap || (w.run.part === STEP.stand && w.run.partT < 240))) this.hush();
    this.loud.step(this.shows);
    this.quiet.step(this.shows);
  }
  /** Something as big as a bowl has the middle of the screen. */
  private get shows(): boolean {
    return this.bowls.busy || this.big.busy;
  }

  draw(w: World): void {
    const { g, desk } = this;
    const { x: camX, lift: camY } = this.view.camera;
    const { width, height } = this.canvas;
    g.clearRect(0, 0, width, height);
    desk.begin(width, height, this.taken);
    const screen: Screen = { width, x: camX, y: camY };
    const cards = this.cards(w, screen);
    const right = width - this.inset.right - this.corner;
    const lives = right - LIVES_WIDE;
    // it is over, and nobody counts anything
    const over = w.room.scene === 8 && w.run.part === STEP.dinner;
    const free = w.room.freeLives || w.room.practice ? right : lives - 6;
    const mids = free - cards > 100 ? [width / 2, Math.round((cards + free) / 2)] : [width / 2];
    const top: Top = { desk, g, paint: this.paint, w, screen, inset: this.inset, touch: this.view.raise > 0, mids, right };
    let from = this.inset.top + 4;
    if (w.room.school) {
      lessonBoard(desk, g, w, this.guide, cards + 4, right, this.inset.top + 6);
      barArrow(g, w, this.inset.left, cards - 6, this.inset.top + 6, this.guide.device === 'touch');
    } else if (!this.view.travels && !over) from = this.row(top, cards, from);
    if (this.view.travels) {
      return this.wipe.draw(g);
    }
    this.big.draw(desk, g, w);
    lastLine(desk, g, w, this.guide, Math.round(camX), Math.round(camY));
    if (!this.shows && w.run.phase !== PHASE.over) {
      const voice = { desk, g, w, screen, from, touch: top.touch, moon: this.moon.busy };
      if (this.loud.now) speak(voice, 'loud', this.loud.now);
      if (this.quiet.now) speak({ ...voice, from: this.loud.now ? from + 30 : from }, 'quiet', this.quiet.now);
    }
    if (w.room.scene === 8) this.moon.draw(desk, g, w, height - 32, top.touch);
    farFriends(desk, this.paint, w, camX, camY, width, height, this.inset.top + 66);
    warnings(desk, g, w, camX, camY);
    const [cx, cy] = [Math.round(camX), Math.round(camY)];
    this.teacher.draw(desk, g, w, cx, cy, width - this.inset.right - 6);
    labels(desk, g, this.paint, w, cx, cy);
    this.words.draw(desk, g, w, cx, cy);
    this.dice.draw(desk, g, this.paint, this.view.sheets.fx, cx, cy);
    this.job.arrows(desk, g, w, camX, camY);
    this.wipe.draw(g);
  }

  /** Everybody's card. Gives back where the last one ends. */
  private cards(w: World, screen: Screen): number {
    const { g } = this;
    let slot = 0;
    const cards = this.inset.left + cardAt(w, w.room.school ? 1 : w.crew);
    // the cards step aside for anyone flying behind them
    const flown = w.heroes.some((h, i) => h.on && (w.crew < 3 || i === w.me) && h.y - screen.y < 100 && h.x - screen.x < cards + 16);
    const behind = covers(w, screen, { x: 0, y: 0, w: cards, h: 40 + this.inset.top });
    // a story, or the thief at work: nobody has to count his health now
    const watches = !!taleOf(w) || (w.room.scene === 1 && w.run.part === 1);
    if (watches || (w.room.scene === 8 && w.run.part === STEP.dinner)) return cards;
    const last = lastCall(w);
    w.heroes.forEach((h, i) => {
      // in school it is about you, and for the last one of all everybody is full
      if (!h.on || ((w.room.school || last) && i !== w.me)) return;
      // your own you can always read. Those of your friends make room
      g.globalAlpha = behind ? (i === w.me ? 0.75 : VEIL) : flown ? (i === w.me ? 0.55 : 0.35) : 1;
      this.desk.put('card', cardBox(w, slot, this.inset));
      playerCard(this.paint, w, h, i, slot++, this.inset, i === w.me ? `${keyFor(this.guide, 'special')}!` : 'Ready!');
    });
    g.globalAlpha = 1;
    return cards;
  }

  /** Lives, clock, job and boss. Gives back the first row that is free for words. */
  private row(t: Top, cards: number, from: number): number {
    const { desk, g, w, screen, right } = t;
    if (w.room.practice) return boss(t, from);
    if (w.room.freeLives) return machineTop(t, from);
    const blue = moonIsHere(w);
    const mid = desk.width / 2;
    const row = moonRow(t);
    // a full crew's cards need the whole first row
    const y = this.inset.top + (w.crew > 2 && cards + LIVES_WIDE > right ? 50 : 0);
    const at = livesAt(w, screen, right, y);
    if (at.small) this.small = 50;
    const small = blue || this.small > 0;
    const [lx, ly] = !blue ? [right, y] : row ? [row.lives, row.livesY] : [mid + 110, desk.height - 24];
    desk.put(
      'lives',
      small
        ? { x: lx - 47, y: ly > 200 ? ly - 7 : ly + 5, w: 48, h: 22 }
        : { x: right - LIVES_WIDE - 5, y: y - 3, w: LIVES_WIDE + 5, h: 66 },
    );
    if (w.room.scene === 8) moonParts(desk, g, w, row?.partsY ?? desk.height - 16, row?.parts, !!row && w.crew > 1);
    // while a bowl is won or lost, the bowl is what it is about
    if (!this.shows || (blue && !this.big.busy)) {
      // the last one of all is between everybody and the moon
      if (this.times && !lastCall(w)) from = clock(t, this.times, from);
      if (!blue) from = this.job.draw(t, t.mids, from);
      else if (!this.moon.busy && !this.loud.now && !this.quiet.now)
        this.job.draw(t, [row?.job ?? mid], row?.jobY ?? desk.height - 40, true, row ? strip(desk.width).room : undefined);
      from = boss(t, from);
    }
    this.bowls.draw(desk, w, lx, ly, mid, small, blue ? 1 : at.alpha);
    if (!w.room.scene && w.run.wave) {
      const box = desk.ask('wave', { x: right - 52, y: y + 66, w: 48, h: 11 });
      if (box) drawText(g, `Wave ${w.run.wave}`, right - 4, box.y + 1, '#fff6d8', 1, 'right');
    }
    return from;
  }

  /** Runs even while the world stands still. */
  curtain(w: World): void {
    const at = w.heroes.filter((h) => h.on);
    const n = Math.max(1, at.length);
    const mean = (key: 'x' | 'y') => at.reduce((a, h) => a + h[key], 0) / n;
    this.wipe.look(mean('x') - this.view.camera.x, mean('y') - this.view.camera.lift - 24);
    this.wipe.step();
  }
}
