import { loadSave, saveKnowsBoost } from '../game/settings';
import { keyText, type Guide } from '../input/layouts';
import { HERO, SWING, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { drawText, textWidth } from './text';

const SWINGS = {
  jarl: ['Side Swing', 'Upswing', 'Hammer Combo', 'Sky Hammer', 'Low Sweep'],
  coach: ['Gadget Jab', 'Card Slap', 'Gadget Combo', 'Air Stab', 'Ankle Zap'],
} as const;

const SHOTS = {
  jarl: { straight: 'Brick Blaster', up: 'High Blast', low: 'Low Blast' },
  coach: { straight: 'Card Throw', up: 'High Throw', low: 'Low Throw' },
} as const;

/** The name of the move behind an event, or nothing if it is not a move. */
export function moveName(e: SimEvent, kind: number, aim: 'low' | 'up' | ''): string {
  const jarl = kind === HERO.jarl;
  switch (e.type) {
    case 'swing': return SWINGS[jarl ? 'jarl' : 'coach'][e.n - 1] ?? '';
    case 'shoot': return SHOTS[jarl ? 'jarl' : 'coach'][aim || 'straight'];
    case 'jump': return 'Jump';
    case 'boost': return 'Gas Boost';
    case 'laugh': return e.n ? '' : 'Belly Laugh';
    case 'camp': return 'Cozy Camp';
    case 'bigone': return 'The Big One';
    case 'print': return 'Brick Wall';
    case 'whistle': return 'Whistle';
    case 'crouch': return 'Crouch';
    case 'fullrun': return 'Unstoppable';
    case 'nat20': return 'Natural 20';
    case 'emote': return jarl ? 'Tiny Viking' : 'Tea Time';
    default: return '';
  }
} // prettier-ignore

/** Things to try, in a good order. The names match `moveName`. */
export function checklist(kind: number): { name: string; keys: string }[] {
  const jarl = kind === HERO.jarl;
  return [
    { name: jarl ? 'Hammer Combo' : 'Gadget Combo', keys: '{smash} x3' },
    { name: SWINGS[jarl ? 'jarl' : 'coach'][SWING.air - 1] ?? '', keys: '{jump}, {smash}' },
    { name: jarl ? 'Brick Blaster' : 'Card Throw', keys: '{shoot}' },
    { name: 'Gas Boost', keys: '{jump}, {jump}' },
    { name: 'Crouch', keys: '{down}' },
    jarl ? { name: 'Brick Wall', keys: 'Hold {down}' } : { name: 'Low Throw', keys: '{down} + {shoot}' },
    { name: jarl ? 'Belly Laugh' : 'Cozy Camp', keys: '{support}' },
    { name: jarl ? 'Tiny Viking' : 'Tea Time', keys: '{emote}' },
  ];
}

/** Names every move in the Back Room and ticks it off a short list. Elsewhere it only introduces the gas boost, once. */
export class Teacher {
  private readonly done = new Set<string>();
  private name = '';
  private t = 0;
  private knowsBoost = loadSave().knowsBoost ?? false;

  constructor(
    private readonly guide: Guide,
    private readonly say: (text: string, small: string, seconds: number, color: string) => void,
  ) {}

  clear(): void {
    this.done.clear();
    this.t = 0;
  }

  on(e: SimEvent, w: World): void {
    if (e.who !== 0 && e.type !== 'feast') return;
    const me = w.heroes[0];
    if (!me) return;
    const introduced = e.type === 'boost' && !this.knowsBoost;
    if (introduced) {
      this.knowsBoost = true;
      saveKnowsBoost();
      this.t = 0;
      this.say('GAS BOOST!', 'Jump again in the air. It costs a little gas.', 2.6, '#ff9a4a');
    }
    if (w.room.name !== 'kitchen') return;
    const name = e.type === 'feast' ? 'Ramen for Everyone' : moveName(e, me.kind, me.crouch ? 'low' : me.aimY < 0 ? 'up' : '');
    if (!name) return;
    // a crouch is the start of other moves, so it never hides their names
    if (name === 'Crouch' && this.t > 30) this.done.add(name);
    else if (!introduced) [this.name, this.t] = [name, 70];
    const list = checklist(me.kind);
    const before = list.every((m) => this.done.has(m.name));
    this.done.add(name);
    if (!before && list.every((m) => this.done.has(m.name))) this.say('YOU KNOW IT ALL', 'The street is waiting.', 2.6, '#8affb0');
  }

  step(): void {
    if (this.t > 0) this.t--;
  }

  draw(g: CanvasRenderingContext2D, w: World, camX: number, camY: number, right: number): void {
    const me = w.heroes[0];
    if (!me || w.room.name !== 'kitchen') return;
    if (this.t > 0) {
      const half = textWidth(this.name, 2) / 2 + 4;
      const x = Math.max(half, Math.min(g.canvas.width - half, me.x - camX));
      const high = me.kind === HERO.jarl ? 84 : 76;
      drawText(g, this.name, x, Math.max(62, me.y - camY - high - Math.max(0, this.t - 64)), '#ffd34d', 2, 'center');
    }
    const list = checklist(me.kind);
    const wide = Math.max(...list.map((m) => textWidth(m.name) + textWidth(keyText(this.guide, m.keys)))) + 30;
    const left = right - wide;
    g.fillStyle = 'rgba(18,10,32,0.62)';
    g.fillRect(left, 38, wide, list.length * 11 + 17);
    drawText(g, 'Try these', left + 6, 42, '#ffd34d');
    list.forEach((m, i) => {
      const y = 54 + i * 11;
      const done = this.done.has(m.name);
      g.fillStyle = done ? '#8affb0' : '#6a4a8a';
      g.fillRect(left + 6, y + 1, 5, 5);
      drawText(g, m.name, left + 15, y, done ? '#8affb0' : '#fff6d8');
      if (!done) drawText(g, keyText(this.guide, m.keys), right - 5, y, '#c9b8e8', 1, 'right');
    });
  }
}
