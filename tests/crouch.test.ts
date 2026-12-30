import { describe, expect, it } from 'vitest';
import { readPad } from '../src/input/gamepad';
import { TouchReader } from '../src/input/touchReader';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, ROOFTOP, quiet, STREET, world } from './helpers';

const t = defaultTuning();
const me = (w: ReturnType<typeof world>, i = 0): Hero => w.heroes[i] as Hero;
const spray = (w: ReturnType<typeof world>) =>
  w.zones.push({ id: 5, kind: ZONE.scent, owner: 255, x: me(w).x, y: FLOOR, w: 34, h: 62, t: 0, life: 120, hp: 1 });

describe('crouching', () => {
  it.each([HERO.jarl, HERO.coach])('perfume passes over a crouched hero and stings a standing one, hero %i', (kind) => {
    const [low, tall] = [world(STREET, [kind]), world(STREET, [kind])];
    const full = me(low).hp;
    hold(low, BTN.down, 5);
    spray(low);
    spray(tall);
    hold(low, BTN.down, 60);
    hold(tall, 0, 60);
    expect(me(low).hp).toBe(full);
    expect(me(tall).hp).toBeLessThan(full);
  });

  it('down plus Smash swings low, down plus Shoot goes under perfume', () => {
    const w = world(KITCHEN, [HERO.coach]);
    w.foes = [];
    const f = spawnFoe(w, FOE.cologne, me(w).x + 32, FLOOR);
    f.rest = 9999;
    hold(w, BTN.down, 5);
    hold(w, BTN.down | BTN.smash, 1);
    expect(me(w).act).toBe(ACT.melee);
    expect(me(w).crouch).toBeGreaterThan(0);
    hold(w, BTN.down, 20);
    expect(f.max - f.hp).toBeCloseTo(t.jabLow.damage * t.whistle.times, 3);
    Object.assign(f, { x: me(w).x + 170, vx: 0, hp: f.max });
    spray(w);
    Object.assign(w.zones.at(-1)!, { x: me(w).x + 90, life: 300 });
    hold(w, BTN.down, 30);
    hold(w, BTN.down | BTN.shoot, 1);
    expect(w.shots[0]?.low).toBe(1);
    expect(hold(w, BTN.down, 60)).toContain('hit');
  });

  it('on a platform a tap of down only ducks, a longer press drops through', () => {
    const w = world(ROOFTOP);
    Object.assign(me(w), { x: 200, y: 184, grounded: 1 });
    hold(w, 0, 5);
    hold(w, BTN.down, steps(t.crouch.dropMs) - 2);
    hold(w, 0, 20);
    expect(me(w).y).toBe(184);
    hold(w, BTN.down, steps(t.crouch.dropMs) + 2);
    hold(w, 0, 60);
    expect(me(w).y).toBe(FLOOR);
  });

  it('JARL lays his wall after half a second down, and never by just standing', () => {
    const w = world(STREET);
    expect(hold(w, 0, 200)).not.toContain('print');
    expect(hold(w, BTN.down, steps(t.wall.holdMs) - 2)).not.toContain('print');
    expect(hold(w, BTN.down, 4)).toContain('print');
  });

  it('sitting down at the camp heals exactly as much as standing in it', () => {
    const healed = (bits: number) => {
      const w = world(STREET, [HERO.coach]);
      me(w).hp = 20;
      w.zones.push({ id: 5, kind: ZONE.camp, owner: 0, x: me(w).x, y: FLOOR, w: 148, h: 70, t: 0, life: 900, hp: 1 });
      hold(w, bits, 90);
      return me(w).hp;
    };
    expect(healed(BTN.down)).toBe(healed(0));
  });
});

describe('emotes', () => {
  it('play once and cost nothing', () => {
    const w = quiet(world(STREET));
    const { hp, gas } = me(w);
    expect(hold(w, BTN.emote, 2)).toContain('emote');
    expect(me(w).act).toBe(ACT.emote);
    // still holding the key does not start another
    expect(hold(w, BTN.emote, steps(t.emote.jarlMs) + 60)).not.toContain('emote');
    expect(me(w).act).toBe(ACT.free);
    expect(me(w).hp).toBe(hp);
    expect(me(w).gas).toBeGreaterThanOrEqual(gas);
  });

  it.each([BTN.left, BTN.jump, BTN.smash, BTN.shoot, BTN.down])('button %i takes over on the same step', (bit) => {
    const w = world(STREET);
    hold(w, BTN.emote, 20);
    const seen = hold(w, bit, 1);
    expect(me(w).act).not.toBe(ACT.emote);
    if (bit === BTN.left) expect(me(w).vx).toBeLessThan(0);
    if (bit === BTN.jump) expect(seen).toContain('jump');
    if (bit === BTN.smash) expect(seen).toContain('swing');
    if (bit === BTN.shoot) expect(seen).toContain('shoot');
    if (bit === BTN.down) expect(me(w).crouch).toBe(1);
  });

  it('do not start while running or in the air', () => {
    const w = world(STREET);
    hold(w, BTN.right, 20);
    expect(hold(w, BTN.right | BTN.emote, 2)).not.toContain('emote');
    hold(w, 0, 20);
    hold(w, BTN.jump, 5);
    expect(hold(w, BTN.emote, 2)).not.toContain('emote');
  });
});

describe('ramen for everyone', () => {
  const E = BTN.emote;
  it.each([2, 3, 4])('%i friends close together share one table with a seat each', (n) => {
    const w = quiet(world(STREET, [HERO.jarl, HERO.coach, HERO.spider, HERO.ink].slice(0, n)));
    const all = (bit: number): [number, number, number] => [n > 1 ? bit : 0, n > 2 ? bit : 0, n > 3 ? bit : 0];
    expect(hold(w, E, 3, all(E))).toContain('feast');
    hold(w, 0, 80);
    const crew = w.heroes.filter((h) => h.on);
    expect(crew.every((h) => h.act === ACT.feast)).toBe(true);
    const xs = crew.map((h) => h.x).sort((a, b) => a - b);
    for (let i = 1; i < n; i++) expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeCloseTo(t.emote.seatWidth, 0);
    hold(w, 0, steps(t.emote.feastMs));
    expect(w.zones.some((z) => z.kind === ZONE.table)).toBe(false);
    expect(crew.every((h) => h.act === ACT.free)).toBe(true);
  });

  it('needs everybody, and needs them close', () => {
    expect(hold(world(STREET), E, 60)).not.toContain('feast');
    const three = world(STREET, [HERO.jarl, HERO.coach, HERO.jarl]);
    expect(hold(three, E, 60, [E, 0, 0])).not.toContain('feast');
    const far = world(STREET, [HERO.jarl, HERO.coach]);
    me(far, 1).x = 800;
    expect(hold(far, E, 60, [E, 0, 0])).not.toContain('feast');
  });

  it('changes nothing but the picture, and one can leave early', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    me(w).hp = 50;
    hold(w, E, 3, [E, 0, 0]);
    hold(w, 0, 40);
    expect(me(w).hp).toBe(50);
    hold(w, BTN.right, 2);
    expect(me(w).act).toBe(ACT.free);
    expect(me(w, 1).act).toBe(ACT.feast);
  });
});

describe('emote controls', () => {
  it('down on the d-pad emotes, down on the stick crouches', () => {
    const pad = (y: number, pressed: number) => ({
      axes: [0, y],
      buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === pressed, touched: false, value: 0 })),
    });
    expect(readPad(pad(0, 13)).bits).toBe(BTN.emote);
    expect(readPad(pad(1, -1)).bits).toBe(BTN.down);
  });

  it('a tap on the portrait emotes even though it is on the stick side', () => {
    const r = new TouchReader();
    r.layout = { stickFrom: 0, stickTo: 400, pads: [], spots: [{ bit: BTN.emote, x: 24, y: 40, r: 30 }] };
    expect(r.update([{ id: 1, x: 30, y: 44 }])).toBe(BTN.emote);
    expect(r.stick).toBeNull();
    expect(r.update([])).toBe(0);
    r.update([{ id: 2, x: 120, y: 200 }]);
    expect(r.stick).not.toBeNull();
  });
});
