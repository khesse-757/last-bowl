import { mayHelp } from '../sim/bowls';
import { plate } from './plate';
import { ROOFS_PART } from '../sim/scenes/rooftops';
import { keyFor, type Guide } from '../input/layouts';
import type { GameView } from '../render/gameView';
import { PART } from '../sim/scenes/block';
import { bossLeft, showsBar } from '../sim/scenes/cheese';
import { isBoss } from '../sim/combat';
import { isFriend } from '../sim/scenes/kit';
import { taleOf } from '../sim/scenes/tales';
import { ACT, FOE, MODE, PHASE, PICKUP, type SimEvent, ZONE } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { waveOf } from '../sim/waves';
import { BowlShow, LIVES_WIDE } from './bowls';
import { FOE_NAMES } from './foes';
import { STEP } from '../sim/scenes/finale';
import { covers, lineAt, livesAt, moonIsHere, VEIL, type Screen } from './clear';
import { Dice } from './dice';
import { JobLine } from './jobLine';
import { COLORS, Painter } from './painter';
import { cardAt, playerCard } from './playerCard';
import { heroMarks } from './heroMarks';
import { Teacher } from './teacher';
import { FIRSTS, LINES } from './lines';
import { lastLine } from './lastLine';
import { moonParts } from './moonParts';
import { MoonTalk, strip } from './moonTalk';
import { drawText, textWidth } from './text';
import { Words } from './words';
import { BigShow } from './bigShow';
import { farFriends, atEdge } from './farFriends';
import { Wipe } from './wipe';
import { barArrow, lessonBoard } from './lessonBoard';

export const TOPPING_NAMES = ['Chili Oil', 'Soft Egg', 'Garlic'] as const;

/** Meters and messages, drawn over the finished picture on the same pixel grid. */
export class Hud {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  private readonly paint: Painter;
  private readonly dice = new Dice();
  private readonly words = new Words();
  private readonly job = new JobLine();
  private readonly teacher: Teacher;
  private readonly bowls: BowlShow;
  private banner = { text: '', small: '', t: 0, color: '#ffd34d', solid: false, scale: 2 };
  readonly wipe = new Wipe();
  /** The crew came here on foot, so there is no curtain to open. */
  walked = false;
  readonly big = new BigShow();
  private readonly moon = new MoonTalk();
  /** Screen edges to keep clear, in world pixels. */
  inset = { left: 0, right: 0, top: 0 };
  /** The time of this level, and of the story so far. */
  times: readonly [level: string, all: string] | null = null;
  /** The lives stay small for a moment, so they never flicker between two sizes. */
  private small = 0;
  /** Room for the pause button, which does not shrink with the picture. */
  private corner = 54;

  constructor(
    private readonly view: GameView,
    private readonly guide: Guide,
  ) {
    this.teacher = new Teacher(guide, (...words) => this.say(...words, true));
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
    this.dice.clear();
    this.words.clear();
    this.job.clear();
    this.teacher.clear();
    this.bowls.clear();
    this.big.clear();
    this.moon.clear();
    this.banner.t = 0;
    this.small = 0;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  say(text: string, small = '', seconds = 1.5, color = '#ffd34d', solid = false, scale = 2): void {
    this.banner = { text, small, t: Math.round(seconds * 60), color, solid, scale };
  }

  on(e: SimEvent, w: World): void {
    this.teacher.on(e, w);
    this.bowls.on(e);
    this.words.on(e);
    this.big.on(e);
    this.moon.on(e);
    switch (e.type) {
      case 'roll':
        return this.dice.add(e);
      case 'link':
        return this.say(e.n > 2 ? `LINK OF ${e.n}!` : 'LINK!', '', 0.9, '#fff3b8', true);
      case 'bigone':
        return this.say('THE BIG ONE', '', 1.8, '#ffd34d', true);
      case 'wave':
        return this.say(waveOf(e.n).title, waveOf(e.n).small, 1.8);
      case 'pick':
        return this.say('JUMP INTO A BOWL', '', 2.4);
      case 'cleared':
        return this.say('CLEARED!', 'It gets worse from here', 2.4, '#8affb0');
      case 'scene':
        this.banner.t = 0;
        if (!this.view.travels && !this.walked) this.wipe.begin();
        this.walked = false;
        // the board has enough to say
        if (w.room.school) return;
        return this.say(w.room.title.toUpperCase(), w.room.words ?? '', 1.9, '#ffd34d', true, 4);
      case 'line':
        // in a Sock Storm the counter does the talking
        if ((w.room.safe || w.room.out) && e.n < 36) return;
        // what friends say to each other at the end is bigger than what somebody mumbles in a fight
        return e.n >= 36 || e.n < 3
          ? this.say(LINES[e.n] ?? '', '', 2, '#fff6d8', true)
          : this.say('', LINES[e.n] ?? '', 2.4, '#fff6d8', true);
      case 'thief':
        return this.say('THE STINK', 'Smelliest thing alive.', 1.7, '#d9e85c', true, 4);
      case 'first':
        if (w.room.freeLives) return;
        return this.say('', FIRSTS[e.n] ?? '', 2.6, '#fff6d8', true);
      case 'gold':
        return this.say('NOW!', this.view.raise > 0 ? 'Special!' : `Special: ${keyFor(this.guide, 'special')}`, 1.9, '#ffd34d', true, 4);
      case 'missed':
        return this.say(
          '',
          w.zones.some((z) => z.kind === ZONE.now && z.t < 100) ? 'Too early! Wait for the gold ring.' : 'Wait for the gold ring.',
          2,
          '#ff9aa4',
          true,
        );
      case 'sign':
        if (w.run.part === STEP.stand) this.banner.t = 0;
        return;
      case 'checkpoint':
        // the bowl drops toward your hands. Not now
        if (w.room.scene === 8 && w.run.part >= STEP.stand) return;
        return this.say('', 'Checkpoint. Nobody can take that away.', 1.8, '#8affb0', true);
    }
  }

  step(w: World): void {
    this.moon.step();
    if (this.small) this.small--;
    this.bowls.step();
    this.job.step(w);
    this.words.step();
    this.dice.step();
    this.teacher.step();
    this.big.step();
    // the whole picture is the eye here
    if (w.room.scene === 8 && (w.run.part === STEP.leap || (w.run.part === STEP.stand && w.run.partT < 240))) this.banner.t = 0;
    if (this.banner.t > 0) this.banner.t--;
  }

  draw(w: World): void {
    const { g } = this;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let slot = 0;
    const { x: camX, lift: camY } = this.view.camera;
    const cards = this.inset.left + cardAt(w, w.room.school ? 1 : w.crew);
    // the cards step aside for anyone flying behind them
    const screen: Screen = { width: this.canvas.width, x: camX, y: camY };
    const flown = w.heroes.some((h, i) => h.on && (w.crew < 3 || i === w.me) && h.y - camY < 100 && h.x - camX < cards + 16);
    const behind = covers(w, screen, { x: 0, y: 0, w: cards, h: 40 + this.inset.top });
    // a story, or the thief at work: nobody has to count his health now
    const watches = !!taleOf(w) || (w.room.scene === 1 && w.run.part === 1);
    // it is over, and nobody counts anything
    const quiet = w.room.scene === 8 && w.run.part === STEP.dinner;
    w.heroes.forEach((h, i) => {
      // your own you can always read. Those of your friends make room
      g.globalAlpha = watches ? 0 : behind ? (i === w.me ? 0.75 : VEIL) : flown ? (i === w.me ? 0.55 : 0.35) : 1;
      // in school it is about you
      if (w.room.school && i !== w.me) return;
      if (h.on && !quiet) playerCard(this.paint, w, h, i, slot++, this.inset, i === w.me ? `${keyFor(this.guide, 'special')}!` : 'Ready!');
    });
    g.globalAlpha = 1;
    if (!this.view.travels) {
      this.world(w);
      this.boss(w);
      this.warnings(w);
    }
    const mid = this.canvas.width / 2;
    if (w.room.school) {
      const right = this.canvas.width - this.inset.right - this.corner;
      lessonBoard(g, w, this.guide, cards + 4, right, this.inset.top + 6);
      barArrow(g, w, this.inset.left, cards - 6, this.inset.top + 6, this.guide.device === 'touch');
    } else if (!w.room.practice && !quiet) {
      const right = this.canvas.width - this.inset.right - this.corner;
      // a full crew's cards need the whole first row
      const row = this.inset.top + (w.crew > 2 && cards + LIVES_WIDE > right ? 34 : 0);
      // its eye, its guns and all of its beams are up there, so in Blue Moon everything that counts sits under the street
      const blue = moonIsHere(w);
      const lives = livesAt(w, screen, right, row);
      if (lives.small) this.small = 50;
      const row1 = this.moonRow(w);
      // nobody can lose a life in here, so there is nothing to count
      if (w.room.freeLives) this.small = 0;
      else if (blue && row1) this.bowls.draw(w, row1.lives, row1.livesY, mid, true, 1);
      else if (blue) this.bowls.draw(w, mid + 110, this.canvas.height - 24, mid, true, 1);
      else this.bowls.draw(w, right, row, mid, this.small > 0, lives.alpha);
      // between the cards and the bowl if it fits there, or under them
      const free = [cards, right - LIVES_WIDE] as const;
      const fits = free[1] - free[0] > 170;
      if (blue && (this.moon.busy || this.banner.t > 0)) this.job.arrows(g, w, this.view.camera.x, this.view.camera.lift);
      else
        this.job.draw(
          g,
          w,
          blue ? (row1?.job ?? mid) : fits ? (free[0] + free[1]) / 2 : mid,
          blue ? (row1?.jobY ?? this.canvas.height - 34) : this.inset.top + (fits ? 8 : w.crew > 2 ? 50 : 38),
          this.view.camera.x,
          this.view.camera.lift,
          screen,
          row1 ? strip(this.canvas.width).room : undefined,
        );
      if (this.times && !blue) {
        const big = w.run.phase === PHASE.done ? 2 : 1;
        drawText(g, this.times[0], right - 4, row + 50, '#ffd34d', big, 'right');
        if (this.times[1] && this.times[1] !== this.times[0])
          drawText(g, this.times[1], right - 4, row + 52 + big * 9, '#c9b8e8', 1, 'right');
      }
      if (!w.room.scene && w.run.wave) drawText(g, `Wave ${w.run.wave}`, right - 4, row + 62, '#fff6d8', 1, 'right');
    }
    if (w.run.phase !== PHASE.over && !(w.room.out && w.run.part) && this.banner.t > 0 && !this.bowls.busy && !this.big.busy) {
      const { text, small, color, solid, scale } = this.banner;
      // step aside for anyone flying through the words
      const { x, lift } = this.view.camera;
      const flying = w.heroes.some((h) => h.on && h.y - lift < 112 && Math.abs(h.x - x - mid) < 120);
      g.globalAlpha = flying && !solid ? 0.3 : 1;
      // a boss keeps his name, the words go below it
      const wide = textWidth(text, scale) > g.canvas.width - 2 * (LIVES_WIDE + 60);
      const long = Math.max(textWidth(text, scale), textWidth(small, 1)) + 8;
      // the lives sit one row lower with a full crew
      const first = wide && w.crew > 2 ? 108 : w.foes.some(isBoss) || w.crew > 2 || wide ? 74 : 54;
      // its name goes under its face, and over nobody else's
      const places = text === 'THE STINK' ? [144] : [first, 54, 74, 108, 132, ...(this.moon.busy || this.view.raise > 0 ? [] : [236])];
      const { y, alpha } = lineAt(w, screen, long, 14 + scale * 8, places);
      // no room for a line of the story anywhere up there: between the thumbs there always is
      const below = alpha < 1 && !(text && small) && this.view.raise > 0 && !this.moon.busy && !moonIsHere(w);
      g.globalAlpha = below ? 1 : Math.min(g.globalAlpha, alpha);
      if (!below) drawText(g, text, mid, y, color, scale, 'center');
      if (below) plate(g, small || text, this.canvas.height - 32);
      else if (small) drawText(g, small, mid, y + 3 + scale * 8, '#fff6d8', 1, 'center');
      g.globalAlpha = 1;
    }
    farFriends(this.paint, w, this.view.camera.x, this.view.camera.lift, this.canvas.width, this.canvas.height, this.inset.top + 66);
    lastLine(g, w, this.guide, Math.round(this.view.camera.x), Math.round(this.view.camera.lift));
    this.big.draw(g, w);
    this.wipe.draw(g);
  }

  /** Runs even while the world stands still. */
  curtain(w: World): void {
    const at = w.heroes.filter((h) => h.on);
    const n = Math.max(1, at.length);
    const mean = (key: 'x' | 'y') => at.reduce((a, h) => a + h[key], 0) / n;
    this.wipe.look(mean('x') - this.view.camera.x, mean('y') - this.view.camera.lift - 24);
    this.wipe.step();
  }

  /** Labels that live in the world: dice, topping names, revive rings, player numbers. */
  private world(w: World): void {
    const { g } = this;
    const [cx, cy] = [Math.round(this.view.camera.x), Math.round(this.view.camera.lift)];
    for (const p of w.pickups) {
      if (p.kind !== PICKUP.topping || p.t < 0) continue;
      drawText(g, TOPPING_NAMES[p.sub] ?? '', p.x - cx, p.y - cy + 4, '#fff6d8', 1, 'center');
    }
    const down = w.tune.down;
    w.heroes.forEach((h, i) => {
      if (!h.on) return;
      const y = h.y - cy;
      if ((w.screen >> i) & 1) heroMarks(g, w, h, h.x - cx, y);
      // far away, his face is at the edge instead
      if (w.mine && !((w.mine >> i) & 1) && atEdge(h.x - cx, y, this.canvas.width, this.canvas.height, 0)) return;
      // friends off screen leave their number at the edge
      const x = Math.max(16, Math.min(this.canvas.width - 16, h.x - cx));
      // whoever was helped up once already gets up by himself, and a bowl goes with it
      if (h.act === ACT.down && w.crew > 1 && mayHelp(w, i)) {
        drawText(g, 'HELP!', x, y - 68, w.run.tick % 40 < 20 ? '#fff6d8' : (COLORS[h.kind] ?? '#fff'), 1, 'center');
        if (h.revive) this.paint.bar(x - 16, y - 58, 32, 5, h.revive / steps(down.reviveMs), '#8affb0', '#2f9a5c');
      } else if (w.crew > 1) drawText(g, String(i + 1), x, y - (h.kind === 0 ? 68 : 62), COLORS[h.kind] ?? '#fff', 1, 'center');
    });
    this.teacher.draw(g, w, cx, cy, this.canvas.width - this.inset.right - 6);
    this.words.draw(g, w, cx, cy);
    this.dice.draw(g, this.paint, this.view.sheets.fx, cx, cy);
  }

  /** Whoever is about to do something nasty off screen gets a sign at the edge. */
  private warnings(w: World): void {
    const { width } = this.canvas;
    for (const f of w.foes) {
      if (f.mode !== MODE.warn && f.mode !== MODE.warnSlam && !(isBoss(f) && f.mode === MODE.act)) continue;
      const x = f.x - this.view.camera.x;
      if (x > 6 && x < width - 6) continue;
      const y = f.y - this.view.camera.lift - 40;
      const left = x <= 6;
      this.g.fillStyle = '#120a20';
      this.g.fillRect(left ? 3 : width - 21, y - 3, 18, 21);
      this.g.fillStyle = w.run.tick % 12 < 6 ? '#ffd34d' : '#ff5f6b';
      this.g.fillRect(left ? 4 : width - 20, y - 2, 16, 19);
      drawText(this.g, '!', left ? 12 : width - 12, y, '#120a20', 2, 'center');
    }
  }

  /** Blue Moon with thumbs on the glass: how it is doing goes to the very top, and the job between the stick and the buttons. Its eye stays free. */
  private moonRow(w: World): { parts: number; partsY: number; job: number; jobY: number; lives: number; livesY: number } | null {
    if (!this.view.raise || !moonIsHere(w)) return null;
    const top = this.inset.top;
    const left = this.inset.left + cardAt(w, w.crew);
    const right = this.canvas.width - this.inset.right - this.corner;
    const row = { job: strip(this.canvas.width).middle, jobY: this.canvas.height - 32, lives: right - 4 };
    // with friends the cards reach as far as its eye, so this goes below them, on the left
    if (w.crew > 1) return { ...row, lives: this.inset.left + 52, livesY: top + 44, parts: this.inset.left + 6, partsY: top + 63 };
    return { ...row, parts: left + 56, partsY: top + 4, livesY: top };
  }

  private boss(w: World): void {
    if (w.room.scene === 8) {
      const row = this.moonRow(w);
      moonParts(this.g, w, row?.partsY ?? this.canvas.height - 16, row?.parts, !!row && w.crew > 1);
      this.moon.draw(this.g, w, this.canvas.height - 32, this.view.raise > 0);
    }
    const parts = w.foes.filter(isBoss);
    // nobody counts the hits of somebody in the shower
    if (
      !parts.length ||
      parts.every(isFriend) ||
      !!taleOf(w) ||
      (w.room.scene === 6 && w.run.part === PART.friend) ||
      (w.room.scene === 8 && !showsBar(w)) ||
      (w.room.scene === 4 && w.run.part !== ROOFS_PART.fight)
    )
      return;
    const share =
      w.room.scene === 8 ? bossLeft(w) : parts.reduce((n, f) => n + Math.max(0, f.hp), 0) / parts.reduce((n, f) => n + f.max, 0);
    const width = 180;
    // where thumbs are, everything goes up to the other words
    const thumbs = this.view.raise > 0;
    const cards = this.inset.left + cardAt(w, w.crew);
    const free = this.canvas.width - this.inset.right - this.corner - LIVES_WIDE;
    const mid = Math.round(thumbs && free - cards > 170 ? (cards + free) / 2 : this.canvas.width / 2);
    const x = mid - width / 2;
    // under the cards of a full crew, not on top of them
    // and never across the face of the moon, or of somebody who flies up there
    const y = thumbs
      ? this.inset.top + (free - cards > 170 ? 25 : w.crew > 2 ? 67 : 55)
      : w.room.scene === 8 || w.room.scene === 4
        ? this.canvas.height - 24
        : w.crew > 2
          ? 56
          : 50;
    const screen = { width: this.canvas.width, x: this.view.camera.x, y: this.view.camera.lift };
    this.g.globalAlpha = covers(w, screen, { x, y, w: width, h: 24 }) ? VEIL + 0.2 : 1;
    this.paint.bar(x, y + 10, width, 7, share, '#ffc145', '#d98a2f');
    const [first] = parts;
    if (first?.kind === FOE.champ) {
      // how dizzy he is. Full means go
      const full = first.mode === MODE.dazed;
      this.paint.bar(
        x + 24,
        y + 19,
        width - 48,
        4,
        full ? 1 : w.run.c / 100,
        full && w.run.tick % 12 < 6 ? '#ffffff' : '#ffe27a',
        '#b07ae0',
      );
    }
    drawText(
      this.g,
      w.room.scene === 8 && first?.kind !== FOE.moon ? 'The Big Cheese' : (FOE_NAMES[first?.kind ?? 0] ?? 'The Old Cheese'),
      mid,
      y,
      '#fff6d8',
      1,
      'center',
    );
    this.g.globalAlpha = 1;
  }
}
