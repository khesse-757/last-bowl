import { describe, expect, it } from 'vitest';
import { startScene } from '../src/sim/scenes';
import { CHAMP_SEES, CHAMP_TALE, COO_SEES, COO_TALE, HOG_SEES, HOG_TALE } from '../src/sim/scenes/beats';
import { finish, SHOOK, things } from '../src/sim/scenes/kit';
import { BLUE, leaveAt, outroOver } from '../src/sim/scenes/outro';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { taleOf } from '../src/sim/scenes/tales';
import { theStink } from '../src/sim/scenes/chase';
import { FOE, HERO } from '../src/sim/state';
import { covers, lineAt } from '../src/ui/clear';
import { hold, world } from './helpers';

const at = (scene: number, part: number, partT: number, kind: number) => {
  const w = world(FIRST_SCENE + scene - 1, [0], 3);
  startScene(w, Math.min(part, 2));
  Object.assign(w.run, { part, partT: partT - 1 });
  if (!w.foes.some((f) => f.kind === kind)) things(w, 0);
  return w;
};

describe('everybody was only hungry', () => {
  it('every regular shows the flyer, the job and the promise, and later what it was worth', () => {
    // enough time to look at each picture, and never two of them at once
    for (const b of [COO_TALE, HOG_TALE, CHAMP_TALE]) {
      expect(b.job - b.flyer).toBeGreaterThan(80);
      expect(b.promise - b.job).toBeGreaterThan(80);
      expect(b.end - b.promise).toBeGreaterThan(80);
    }
    for (const b of [COO_SEES, HOG_SEES, CHAMP_SEES]) {
      expect(b.to - b.from).toBeGreaterThan(60);
      // then the ember in our tin, one line, and time to be ashamed
      expect(b.tin).toBeGreaterThan(b.to);
      expect(b.gone - b.line).toBeGreaterThan(100);
    }
  });

  it('the Champ hears it from the Stink itself, and the words stay off the picture', () => {
    const w = world(FIRST_SCENE + 5, [0], 3);
    startScene(w, 2);
    const seen: string[] = [];
    let near = 0;
    for (let n = 0; n < CHAMP_TALE.end + 5; n++) {
      w.step([0, 0, 0, 0]);
      const t = taleOf(w);
      if (t && seen.at(-1) !== t.clip) seen.push(t.clip);
      const s = theStink(w);
      if (t?.clip === 'champwants' && s && Math.abs(s.x - t.x) < 90) near++;
      if (!t) continue;
      const screen = { width: 480, x: t.x - 240, y: 0 };
      const { y, alpha } = lineAt(w, screen, 200, 24, [74, 54, 74, 108, 132, 236]);
      expect(alpha === 1 ? covers(w, screen, { x: 140, y, w: 200, h: 24 }) : false).toBe(false);
    }
    expect(seen).toEqual(['flyer', 'champjob', 'champwants']);
    expect(near).toBeGreaterThan(60);
  });

  it('the Road Hog spins out, salutes, and gives us the road', () => {
    const w = at(5, 3, 1, FOE.hog);
    const faces = new Set<number>();
    const seen: string[] = [];
    for (let n = 0; n < HOG_SEES.done - 2; n++) {
      w.step([0, 0, 0, 0]);
      const f = w.foes.find((o) => o.kind === FOE.hog)!;
      expect(f.tag).toBe(SHOOK);
      faces.add(f.face);
      seen.push(...w.events.map((e) => e.type));
    }
    expect(faces.size).toBe(2);
    expect(seen.filter((e) => e === 'skid').length).toBeGreaterThan(2);
    expect(seen).toContain('thought');
  });

  it('Big Coo carries everybody off her roof and drops them on the bus', () => {
    const w = world(FIRST_SCENE + 3, [0, 1, 2, 3], 3);
    startScene(w, 4);
    const coo = things(w, FOE.coo)[0]!;
    Object.assign(coo, { tag: SHOOK, y: 234 });
    w.run.part = 5;
    finish(w);
    const from = coo.x;
    for (let n = 0; n < 700 && !outroOver(w); n++) w.step([0, 0, 0, 0]);
    expect(outroOver(w)).toBe(true);
    expect(coo.x).toBeGreaterThan(from + 200);
    for (const h of w.heroes) expect(Math.abs(h.x - coo.x)).toBeLessThan(50);
    const bus = world(FIRST_SCENE + 4, [0, 1, 2, 3], 3);
    startScene(bus, 0);
    expect(bus.heroes.every((h) => !h.grounded)).toBe(true);
    hold(bus, 0, 70);
    expect(bus.heroes.every((h) => h.grounded && h.y < 200)).toBe(true);
    hold(bus, 0, 200);
    expect(things(bus, FOE.coo)).toHaveLength(0);
  });

  it('on the stoop it is COACH who farts, a full second after the words, and then the light goes blue', () => {
    const w = world(FIRST_SCENE + 6, [0, 3], 3);
    startScene(w);
    finish(w);
    const when: Record<string, number> = {};
    for (let n = 0; n < 400 && !outroOver(w); n++) {
      w.step([0, 0, 0, 0]);
      for (const e of w.events) if (['line', 'smell', 'bluelight'].includes(e.type)) when[e.type] ??= w.run.t;
      for (const e of w.events) if (e.type === 'smell') expect(w.heroes[e.who]!.kind).toBe(HERO.coach);
    }
    expect(when.smell! - when.line!).toBeGreaterThanOrEqual(60);
    expect(when.bluelight).toBe(BLUE.from);
    expect(BLUE.from).toBeGreaterThan(when.smell!);
    expect(leaveAt(w)).toBeGreaterThan(BLUE.full);
  });
});
