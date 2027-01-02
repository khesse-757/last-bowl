import { FLOOR } from '../sim/rooms';
import { BACK } from '../sim/scenes/blue/plan';
import { Rng } from '../sim/rng';
import { FOE, FREE, GATE, type SimEvent } from '../sim/state';
import { frameAt, frameOver } from './clips';
import type { Easel, Sheet } from './sheet';

interface Bit {
  sheet: string;
  clip: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pull: number;
  t: number;
  life: number;
  loop: boolean;
  /** Shows in front of gas. */
  solid: boolean;
}

/** What each missile leaves behind, by kind. */
const SPLATS = ['shoe', 'egg', 'glass', 'china', 'shoe', 'trash'] as const;

/** Sparks, dust and stars. Looks only: started by sim events, never read by the sim. */
export class Effects {
  private bits: Bit[] = [];
  private readonly rng = new Rng(4);
  /** Fewer bits on slow devices. */
  share = 1;
  /** Players at this screen, one bit each. A friend's hits are only small sparks, so you never lose yourself. */
  people = 1;
  /** Who has Chili Oil, by player. */
  hot: readonly boolean[] = [];

  constructor(private readonly sheets: Record<string, Sheet>) {}

  clear(): void {
    this.bits = [];
    this.plumes = [];
  }

  private add(sheet: string, clip: string, x: number, y: number, more: Partial<Bit> = {}): void {
    if (this.bits.length > 90) this.bits.shift();
    const holds = this.sheets[sheet]?.info.clips[clip]?.holds ?? [1];
    const life = holds.reduce((a, b) => a + b, 0) * 5;
    this.bits.push({ sheet, clip, x, y, vx: 0, vy: 0, pull: 0, t: 0, life, loop: false, solid: true, ...more });
  }

  private dust(x: number, y: number, count: number, speed: number): void {
    const n = Math.max(2, Math.round(count * this.share));
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const v = speed * (0.4 + this.rng.next() * 0.6);
      this.add('fx', 'dust', x + side * 6, y - 2, { vx: side * v, vy: -0.2 - this.rng.next() * 0.3, solid: false, t: this.rng.int(0, 5) });
    }
  }

  private chips(clip: string, x: number, y: number, count: number, speed: number, dir = 0): void {
    for (let i = 0; i < count * this.share; i++) {
      const vx = dir * speed * 0.7 + (this.rng.next() - 0.5) * speed * 2;
      const name = clip === 'brick' ? `brick${i % 4}` : clip;
      this.add('fx', name, x, y, { vx, vy: -speed * (0.6 + this.rng.next()), pull: 0.18, life: 34, loop: true });
    }
  }

  /** Somebody at this screen. A friend's hits stay small, so you never lose yourself. */
  private own(who: number): boolean {
    return who < 0 || !!((this.people >> who) & 1);
  }

  /** Where the last few plumes were. Only one at a time in the same place: more of them say nothing more. */
  private plumes: { x: number; y: number; t: number }[] = [];
  private free(x: number, y: number): boolean {
    if (this.plumes.some((p) => Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < 80)) return false;
    this.plumes.push({ x, y, t: 26 });
    return true;
  }

  private spark(x: number, y: number, dir: number): void {
    this.add('fx', 'spark', x, y, { vx: dir * 0.4 });
  }

  private chunks(x: number, y: number, dir: number, count: number): void {
    for (let i = 0; i < count; i++)
      this.add('chunk', 'loop', x - dir * 14, y, {
        vx: -dir * (0.6 + this.rng.next() * 2) + (this.rng.next() - 0.5) * 2,
        vy: -2 - this.rng.next() * 2.4,
        pull: 0.2,
        life: 34,
        loop: true,
        t: i * 5,
      });
  }

  on(e: SimEvent): void {
    const { x, y, n, dir } = e;
    switch (e.type) {
      case 'jump':
        return this.dust(x, y, 4, 0.8);
      case 'land':
        return this.dust(x, y, n > 5 ? 8 : 5, n > 5 ? 1.8 : 1.1);
      case 'boost':
        this.add('burst', 'pop', x, y + 8);
        return this.dust(x, Math.min(FLOOR, y + 24), 6, 1.6);
      case 'free':
        if (n === FREE.vault) {
          this.add('shock', 'shock', x, Math.min(FLOOR, y + 16));
          return this.chips('dizzy', x, y + 12, 3, 1.6);
        }
        if (n === FREE.wallKick) return this.dust(x - dir * 12, y - 6, 5, 1.2);
        if (n === FREE.dash) return this.chips('petal', x, y - 20, 5, 1.5);
        if (n === FREE.fly) return this.chips('card', x, y, 6, 1.4);
        if (n === FREE.hop) return this.chips('card', x, y, 2, 1);
        return this.dust(x, y, 3, 0.7);
      case 'grab':
        return this.dust(x, y, 2, 0.4);
      case 'turn':
      case 'stop':
        return this.dust(x + (e.type === 'stop' ? dir * 8 : -dir * 8), y, 2, 0.7);
      case 'toot':
        return this.dust(x, y + 8, 2, 0.4);
      case 'hit':
        // chili: every hit of his spits fire
        if (this.hot[e.who])
          for (const s of [-1, 0, 1])
            this.add('marks', 'flame', x + s * 7, y + 4, {
              vx: s * 0.9 + dir * 0.6,
              vy: -1.1 - (s ? 0 : 0.6),
              pull: 0.05,
              life: 20,
              loop: true,
            });
        if (!this.own(e.who)) return this.spark(x + dir * 4, y, dir);
        if (n >= 20 && this.free(x, y)) this.add('burst', 'bang', x, y);
        else this.add('fx', 'spark', x + dir * 4, y, { vx: dir * 0.4 });
        if (n >= 10) this.chips('dizzy', x, y, n >= 20 ? 4 : 1, 2.2, dir);
        return;
      case 'works':
        // a crunch on the side you hit, now and then a big one. With four of you on one boss he has to stay visible
        if (!this.own(e.who)) return this.chunks(x, y, dir, 1);
        if (!this.free(x, y)) return this.chunks(x, y, dir, 1);
        this.add('burst', 'bang', x - dir * 26, y);
        return this.chunks(x, y, dir, 3);
      case 'barely':
        return this.add('chip', 'loop', x - dir * 10, y, { vx: -dir * 1.2, vy: -1.6, pull: 0.18, life: 26, loop: true });
      case 'nope':
        return this.add('clang', 'pop', x - dir * 10, y);
      case 'blast': {
        const a = (n * Math.PI) / 180;
        const mine = (this.people >> e.who) & 1;
        if (mine) this.add('burst', 'bang', x + Math.cos(a) * 12, y + Math.sin(a) * 12);
        for (let i = 0; i < (mine ? 11 : 4); i++) {
          const b = a + (i / 10 - 0.5) * 1.05;
          const v = 5 + this.rng.next() * 3.5;
          this.add('fx', `brick${i % 4}`, x, y, { vx: Math.cos(b) * v, vy: Math.sin(b) * v - 0.5, pull: 0.16, life: 15, loop: true });
        }
        return;
      }
      case 'crash':
        return this.chips('card', x, y, 5, 2.4);
      case 'clang':
        return this.add('burst', 'pop', x, y);
      case 'gate':
        this.dust(x, y + 36, 6, 2);
        // crates fall over, a shutter runs up into the ceiling, anything else is gone in a puff
        if (n === GATE.boxes)
          for (let i = 0; i < 5; i++)
            this.add('boxes', `box${i % 3}`, x, y + 40 - i * 33, {
              vx: (i % 2 ? 1 : -1) * (1 + i * 0.5),
              vy: -2 - i * 0.4,
              pull: 0.3,
              life: 46,
            });
        else if (n === GATE.slats) for (let i = 0; i < 5; i++) this.add('slats', 'mid', x, y + 6 - i * 33, { vy: -6.5, life: 34 });
        else this.add('burst', 'poof', x, y);
        return;
      case 'soak':
        return this.chips('petal', x, y, 10, 3);
      case 'friend':
        for (let i = 0; i < 4; i++) this.add('fx', 'plus', x + (i - 1.5) * 12, y - (i % 2) * 8, { vy: -0.7, life: 44, loop: true });
        return;
      case 'pump':
        return this.dust(x, y + 20, n ? 9 : 2, n ? 3 : 0.8);
      case 'lights':
      case 'clap':
        return this.add('burst', 'pop', x, y);
      case 'open':
        return this.chips('dizzy', x, y, 10, 3);
      case 'ropes':
        for (let i = -4; i < 5; i++) this.dust(x + i * 56, y, 2, 1.6);
        return;
      case 'burst':
        for (let i = 0; i < 5; i++) this.add('boom', 'bang', x + (i - 2) * 46, y + (i % 2) * 40, { life: 24 + i * 6 });
        return this.chips('dizzy', x, y, 24, 5);
      case 'kickup':
        return this.dust(x, y - 3, 1, 1.4);
      case 'sea':
        this.chips('petal', x, y, 7, 3);
        return this.dust(x, y, 5, 2);
      case 'skid':
        return this.dust(x - dir * 30, y - 2, 9, 3);
      case 'gust':
        return this.dust(x + dir * 50, 230, 6, 3);
      case 'bubble':
        return this.add('burst', 'pop', x, y);
      case 'cake':
        return this.add('fx', 'spark', x, y - 5);
      case 'splash':
        return this.chips('petal', x, y, 9, 3.4);
      case 'crack':
        this.add('burst', 'bang', x, y);
        return this.dust(x, y, 8, 3);
      case 'snap':
        return this.chips('brick', x, y, 1, 0.8);
      case 'god':
        this.add('burst', 'pop', x, y + 20);
        return this.chips('dizzy', x, y, 12, 3.6);
      case 'shrink':
        this.add('burst', 'poof', x, y);
        for (const s of [-1, 1]) this.add('ha', 'ha', x + s * 20, y - 14, { vx: s * 1.2, vy: -0.6, life: 26 });
        return;
      case 'divehit':
        if (!this.own(e.who)) return this.spark(x, y, dir);
        if (this.free(x, y)) this.add('burst', 'bang', x, y);
        return this.chips('card', x, y, 5, 2.6, dir);
      case 'strike':
        return this.chips('dizzy', x, y, n * 2, 1.4 + n * 0.5, dir);
      case 'bright':
        this.add('burst', 'pop', x, y + 10);
        return this.chips('card', x, y, 6, 2.6);
      case 'heal':
        for (let i = 0; i < 3; i++) this.add('fx', 'plus', x + (i - 1) * 12, y - (i % 2) * 6, { vy: -0.6, life: 34, loop: true });
        return;
      case 'cardhit': {
        this.spark(x, y, 0);
        const count = n === 20 ? 6 : this.rng.int(0, 2) ? 0 : 1;
        return this.chips('card', x, y, this.own(e.who) ? count : 0, n === 20 ? 3.4 : 1.7, dir);
      }
      case 'nat20':
        if (!this.own(e.who)) return this.add('burst', 'pop', x, y + 6);
        this.add('burst', 'pop', x, y + 6);
        this.add('burst', 'bang', x, y);
        return this.chips('dizzy', x, y, 14, 3.4);
      case 'bounce':
        return this.add('fx', 'spark', x, y);
      case 'chai':
      case 'ride':
      case 'charged':
        return this.chips('dizzy', x, y, 4, 1.6);
      case 'carhit':
        this.add('burst', 'bang', x, y);
        return this.chips('dizzy', x, y, 5, 3, dir);
      case 'ink':
        this.add('burst', 'pop', x, y + 20);
        return this.chips('petal', x, y, 12, 2.4);
      case 'boom':
        this.add('burst', n === 2 ? 'bang' : 'pop', x + dir * 6, y + (n === 2 ? 0 : 20));
        this.dust(x - dir * 34, y + 22, n * 3, n * 1.1);
        return this.chips('petal', x, y, n * 5, 1.4 + n, dir);
      case 'boomhit':
        if (!this.own(e.who) || !this.free(x, y)) return this.chips('petal', x, y, n * 2, 1.6, dir);
        this.add('burst', n === 2 ? 'bang' : 'pop', x, y + (n === 2 ? 0 : 18));
        if (n === 2) this.add('burst', 'poof', x + dir * 16, y);
        return this.chips('petal', x, y, n * 6, 1.6 + n, dir);
      case 'knee':
        return this.add('fx', 'spark', x, y);
      case 'glows':
        this.add('burst', 'pop', x, y + 22);
        return this.chips('dizzy', x, y, 6, 2);
      case 'punt':
        this.add('burst', 'bang', x + dir * 8, y);
        this.dust(x - dir * 14, y + 24, 8, 2.4);
        return this.chips('dizzy', x, y, 6, 2.6, dir);
      case 'punthit':
        if (!this.own(e.who)) return this.chips('dizzy', x, y, 3, 2.6, dir);
        if (this.free(x, y)) this.add('burst', 'bang', x, y);
        return this.chips('dizzy', x, y, n ? 10 : 4, n ? 4 : 2.6, dir);
      case 'meteor':
        return this.add('burst', 'pop', x, y + 20);
      case 'crater':
        this.add('boom', 'bang', x, y - 6, { life: 22 });
        this.dust(x, y, 12, 3);
        return this.chips('brick', x, y - 4, 7, 3.4);
      case 'lidhit':
        this.dust(x, y + 20, 5, 1.6);
        return this.chips('petal', x, y, 3, 2);
      case 'pupil':
        this.add('burst', 'bang', x, y);
        return this.chips('dizzy', x, y, Math.min(14, 4 + n / 4), 4);
      case 'eyepop':
        this.add('boom', 'bang', x, y, { life: 16 });
        return this.dust(x, y + 26, 10, 3);
      case 'dizzy':
        this.add('boom', 'bang', x, y, { life: 18 });
        this.add('burst', 'pop', x, y + 20);
        return this.chips('dizzy', x, y, 14, 4.4);
      case 'turned':
        this.add('burst', 'bang', x, y);
        this.add('burst', 'pop', x, y + 18);
        return this.chips(n === BACK.card ? 'card' : n === BACK.push ? 'petal' : 'dizzy', x, y, 14, 4.6);
      case 'push':
        this.add('fx', 'spark', x + dir * n * 0.6, y);
        return this.chips('petal', x + dir * n * 0.6, y, 3, 3);
      case 'moldclear':
        for (let i = 0; i < 5; i++) this.add('burst', 'poof', x + (i - 2) * n * 0.2, y - 6 - (i % 2) * 10, { vy: -0.5 });
        return this.dust(x, y, 12, 2.6);
      case 'blisterpop':
        this.add('burst', 'pop', x, y);
        return this.chips('dizzy', x, y, 10, 3);
      case 'clapwarn':
        return this.dust(x, FLOOR, 6, 1.4);
      case 'clapped':
        this.add('boom', 'bang', x, y, { life: 18 });
        return this.dust(x, FLOOR, 12, 3.2);
      case 'maskbreak': {
        // the piece that is off flies away in shards, from the middle of its quarter
        const [mx, my] = [x + (n % 2 ? -70 : 70), n < 3 ? 70 : 170];
        this.add('boom', 'bang', mx, my, { life: 20 });
        for (let i = 0; i < 5; i++) this.add('burst', 'pop', mx + ((i * 41) % 90) - 45, my + ((i * 29) % 60) - 20);
        for (let i = 0; i < 12; i++)
          this.add('maskshard', 'loop', mx + ((i * 37) % 90) - 45, my + ((i * 23) % 60) - 30, {
            vx: (this.rng.next() - 0.5) * 6,
            vy: -2 - this.rng.next() * 4,
            pull: 0.2,
            life: 70,
            loop: true,
            t: i * 5,
          });
        return this.chips('dizzy', mx, my, 14, 5);
      }
      case 'blown':
        for (let i = 0; i < 16; i++) this.dust(x + (i - 8) * 24, FLOOR - (i % 4) * 26, 2, 5);
        return;
      case 'cameo':
        this.add('boom', 'bang', x - dir * 230, y - 40, { life: 16 });
        return this.dust(x - dir * 60, y, 14, 3.4);
      case 'hugejump':
        for (let i = 0; i < 10; i++) this.dust(x + (i - 5) * 30, y, 3, 3.4);
        return this.add('boom', 'bang', x, y, { life: 18 });
      case 'grabbed':
        this.dust(x, y + 50, 10, 2.4);
        return this.chips('dizzy', x, y, 12, 4);
      case 'cameohit':
        return this.dust(x, y, 14, 3);
      case 'moldhint':
        // one at a time
        if (this.bits.some((b) => b.sheet === 'moldhint')) return;
        return this.add('moldhint', 'loop', x, Math.max(70, y - 26), { life: 110, loop: true });
      case 'inkhit':
        return this.chips('petal', x, y, this.own(e.who) ? 3 : 1, 1.8, dir);
      case 'wallhit':
        return this.chips('brick', x, y, 2, 1.4);
      case 'fullrun':
        return this.dust(x - dir * 10, y, 8, 1.6);
      case 'slam':
        this.dust(x, y, 6 + n * 2, 1.4 + n * 0.5);
        return this.add('burst', 'bang', x, y - 6);
      case 'splat':
        return this.add('splat', SPLATS[n] ?? 'shoe', x, y + 4, { life: 18 });
      case 'kaboom':
        this.add('boom', 'bang', x, y, { life: 24 });
        this.dust(x, y + 8, 10, 2.2);
        return this.chips('brick', x, y, 6, 3);
      case 'lidclang':
      case 'batback':
        return this.add('burst', 'pop', x, y);
      case 'glass':
        for (const s of [-1, 0, 1]) this.add('splat', 'glass', x + s * 12, y + s * 6, { life: 22 });
        return this.chips('brick', x, y, 5, 3);
      case 'lampfall':
        this.add('burst', 'bang', x, y - 8);
        for (const s of [-1, 0, 1]) this.add('marks', 'flame', x + s * 9, y - 2, { life: 50, loop: true });
        return this.dust(x, y, 6, 1.6);
      case 'flip':
      case 'bossin':
        return this.dust(x, y + 20, 10, 2);
      case 'cratebreak':
      case 'crumbled':
        this.dust(x, y, 8, 1.8);
        return this.chips('brick', x, y, 8, 3);
      case 'shutter':
      case 'pop':
        return this.add('burst', 'pop', x, y);
      case 'boil':
        return this.dust(x, y, 6, 1);
      case 'lidsplit':
        for (const s of [-1, 1]) this.add('missiles', 'lidhalf', x, y, { vx: s * 2.4, vy: -3.4, pull: 0.2, life: 44 });
        return this.add('burst', 'bang', x, y);
      case 'lasthit':
        for (let i = 0; i < 6; i++) this.add('burst', 'pop', x + Math.cos(i) * 24, y + Math.sin(i * 1.7) * 20);
        return;
      case 'freshair':
        for (let i = 0; i < 10; i++) this.add('burst', i % 2 ? 'pop' : 'bubble', x + Math.cos(i * 0.63) * 34, y + Math.sin(i * 0.63) * 26);
        return this.chips('dizzy', x, y, 10, 4);
      case 'laundry':
        for (let i = 0; i < 26; i++)
          this.add('burst', i % 2 ? 'pop' : 'bang', x + Math.cos(i * 2.4) * (30 + i * 9), y + Math.sin(i * 2.4) * (16 + i * 3));
        return;
      case 'golden':
        for (let i = 0; i < 7; i++) this.add('burst', 'pop', x + Math.cos(i * 0.9) * 26, y + Math.sin(i * 0.9) * 20);
        return this.chips('dizzy', x, y, 18, 4.4);
      case 'lanternpop':
        this.add('burst', 'bang', x, y);
        for (let i = 0; i < 6; i++) this.add('burst', 'pop', x + Math.cos(i * 1.05) * 20, y + Math.sin(i * 1.05) * 16);
        return this.chips('dizzy', x, y, 8 + Math.min(10, n), 3);
      case 'stinkpop':
        this.add('burst', 'poof', x, y);
        for (let i = 0; i < n * 2; i++) this.add('burst', 'pop', x + Math.cos(i * 1.3) * n * 10, y + Math.sin(i * 1.3) * n * 8);
        return this.chips('dizzy', x, y, 3 + n * 2, 2.4);
      case 'airblast':
        for (let i = 0; i < 12; i++)
          this.add('burst', i % 2 ? 'pop' : 'bang', x + Math.cos(i * 0.52) * n * 0.7, y + Math.sin(i * 0.52) * n * 0.6);
        return this.chips('dizzy', x, y, 12, 4);
      case 'turbo':
        return this.chips('dizzy', x, y, 14, 3.4);
      case 'goldsock':
        return this.chips('dizzy', x, y, 8, 2.4);
      case 'broke':
        return this.chips('dizzy', x, y - 10, 6, 2.6);
      case 'forks':
        return this.add('burst', 'pop', x, y);
      case 'shelf':
        return n ? this.dust(x, y + 8, 8, 1.6) : undefined;
      case 'rustle':
        return this.dust(x, y, 5, 1);
      case 'skyfall':
        return this.dust(x, y - 20, 4, 0.8);
      case 'skyhammer':
        this.dust(x, y, 6 + n * 3, 1.6 + n * 0.5);
        this.chips('brick', x, y - 4, 2 + n * 2, 1.8 + n * 0.4);
        return this.add('burst', 'bang', x, y - 8);
      case 'poof':
        this.add('burst', 'poof', x, y);
        return n === FOE.cheese ? this.chips('dizzy', x, y, 10, 3) : undefined;
      case 'split':
        this.add('burst', 'bang', x, y);
        return this.add('burst', 'poof', x, y);
      case 'laugh':
        if (!n) return;
        for (const s of [-1, 1]) this.add('ha', 'ha', x + s * 26, y - 14, { vx: s * 1.6, vy: -0.7, life: 26 });
        return this.add('burst', 'pop', x, y + 20);
      case 'bigone':
        this.add('nova', 'nova', x, FLOOR, { life: 40 });
        return this.chips('dizzy', x, y, 16, 4.6);
      case 'ready':
        this.add('burst', 'pop', x, y + 26);
        return this.chips('dizzy', x, y, 7, 2.2);
      case 'link':
        return this.chips('dizzy', x, y, 4 + n * 3, 2.8);
      case 'finish':
        return this.dust(x, y, 10, 2.4);
      case 'brace':
        return this.dust(x, y + 38, 6, 1.2);
      case 'getsout':
        this.add('shock', 'shock', x, y + 20);
        return this.dust(x, y + 20, 12, 3.4);
      case 'blocked':
        return this.add('fx', 'spark', x, y);
      case 'wallbreak':
        return this.chips('brick', x, y, 9, 2.4);
      case 'print':
        return this.dust(x, y, 3, 0.6);
      case 'whistle':
        return this.add('fx', 'note', x, y - 8, { vy: -0.5, life: 30, loop: true });
      case 'shield':
        this.add('burst', 'bubble', x, y, { life: 14, loop: true });
        return this.chips('dizzy', x, y, 4, 2);
      case 'food':
      case 'topping':
      case 'revived':
        return this.chips('dizzy', x, y, 6, 2);
      case 'hurt':
        return this.add('fx', 'spark', x, y);
    }
  }

  step(): void {
    for (const p of this.plumes) p.t--;
    this.plumes = this.plumes.filter((p) => p.t > 0);
    this.bits = this.bits.filter((b) => {
      b.t++;
      b.x += b.vx;
      b.y += b.vy;
      b.vy += b.pull;
      if (!b.pull) b.vx *= 0.92;
      if (b.pull && b.y > FLOOR - 2 && b.vy > 0) {
        b.y = FLOOR - 2;
        b.vy *= -0.4;
        b.vx *= 0.6;
      }
      return b.t < b.life;
    });
  }

  draw(stage: Easel, camera: number, lift: number): void {
    for (const b of this.bits) {
      const sheet = this.sheets[b.sheet];
      const clip = sheet?.info.clips[b.clip];
      if (!sheet || !clip) continue;
      const frame =
        b.sheet === 'nova'
          ? frameOver(clip, b.t, b.life)
          : b.sheet === 'ha'
            ? (clip.frames[Math.min(2, Math.floor(b.t / 5))] ?? 0)
            : frameAt(clip, b.t, b.loop);
      stage.draw({ sheet, frame, x: b.x - camera, y: b.y - lift }, b.solid);
    }
  }
}
