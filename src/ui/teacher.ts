import { STEP } from '../sim/scenes/finale';
import { loadSave, saveKnowsBoost } from '../game/settings';
import { keyText, type Guide } from '../input/layouts';
import { HERO, type SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { checklist, moveName } from './names';
import type { Desk } from './desk';
import { drawText, textWidth } from './text';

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
    if (e.who !== w.me && e.type !== 'feast') return;
    const me = w.heroes[w.me];
    if (!me) return;
    const introduced = e.type === 'boost' && !w.room.onlyGas && !this.knowsBoost && !(w.room.scene === 8 && w.run.part >= STEP.stand);
    if (introduced && w.room.school) {
      // the lesson is about nothing else
      this.knowsBoost = true;
      saveKnowsBoost();
    } else if (introduced) {
      this.knowsBoost = true;
      saveKnowsBoost();
      this.t = 0;
      this.say('', 'GAS BOOST! The third jump costs gas.', 2.2, '#ff9a4a');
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

  draw(desk: Desk, g: CanvasRenderingContext2D, w: World, camX: number, camY: number, right: number): void {
    const me = w.heroes[w.me];
    if (!me || w.room.name !== 'kitchen') return;
    if (this.t > 0) {
      const half = textWidth(this.name, 2) / 2 + 4;
      const x = Math.max(half, Math.min(g.canvas.width - half, me.x - camX));
      const high = me.kind === HERO.jarl ? 84 : 76;
      const at = desk.words('move', this.name, x, Math.max(62, me.y - camY - high - Math.max(0, this.t - 64)), 2);
      if (at) drawText(g, this.name, at.x, at.y, '#ffd34d', 2, 'center');
    }
    // somebody is here to fight, so the list steps aside
    if (w.run.c) return;
    // first the name of the room, then the list
    if (w.run.tick < 190) return;
    // three at a time. What he did stays green for a moment, then the next one moves up
    const all = checklist(me.kind);
    const list = all.filter((m) => !this.done.has(m.name) || (this.t > 0 && m.name === this.name)).slice(0, 3);
    if (!list.length) return;
    const wide = Math.max(...list.map((m) => textWidth(m.name) + textWidth(keyText(this.guide, m.keys)))) + 36;
    const left = right - wide;
    const top = 48;
    if (!desk.ask('list', { x: left, y: top - 4, w: wide, h: list.length * 13 + 17 })) return;
    g.fillStyle = 'rgba(18,10,32,0.62)';
    g.fillRect(left, top - 4, wide, list.length * 13 + 17);
    drawText(g, 'Try these', left + 8, top, '#ffd34d');
    drawText(g, `${all.filter((m) => this.done.has(m.name)).length} of ${all.length}`, right - 8, top, '#c9b8e8', 1, 'right');
    list.forEach((m, i) => {
      const y = top + 13 + i * 13;
      const done = this.done.has(m.name);
      g.fillStyle = done ? '#8affb0' : '#6a4a8a';
      g.fillRect(left + 8, y + 1, 5, 5);
      drawText(g, m.name, left + 17, y, done ? '#8affb0' : '#fff6d8');
      if (!done) drawText(g, keyText(this.guide, m.keys), right - 8, y, '#c9b8e8', 1, 'right');
    });
  }
}
