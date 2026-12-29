import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../src/game/settings';
import { arrange } from '../src/input/touch';
import { TouchReader } from '../src/input/touchReader';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, SWING, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const me = (w: ReturnType<typeof world>): Hero => w.heroes[0] as Hero;

/** Things the feel pass review caught. */
describe.each([HERO.jarl, HERO.coach])('holding Smash, hero %i', (kind) => {
  it('never locks out Down, and standing up works too', () => {
    const w = world(KITCHEN, [kind]);
    hold(w, BTN.smash, 50);
    hold(w, BTN.smash | BTN.down, 60);
    expect(me(w).combo).toBe(SWING.low);
    expect(me(w).crouch).toBeGreaterThan(0);
    hold(w, BTN.smash, 60);
    expect(me(w).combo).toBeLessThan(SWING.air);
    expect(me(w).crouch).toBe(0);
  });

  it('Down and Smash on the same step is a low swing', () => {
    const w = world(KITCHEN, [kind]);
    hold(w, BTN.smash | BTN.down, 1);
    expect(me(w).combo).toBe(SWING.low);
  });

  it.each([[BTN.support, kind === HERO.jarl ? 'laugh' : 'camp'], [BTN.jump, 'jump']] as const)('a tap of button %i is never lost', (bit, event) => {
    for (let late = 1; late < 70; late += 3) {
      const w = world(KITCHEN, [kind]);
      w.foes = [];
      me(w).gas = 80;
      hold(w, BTN.smash, late);
      const seen = [...hold(w, BTN.smash | bit, 4), ...hold(w, BTN.smash, 75)];
      expect(seen, `${late} steps in`).toContain(event);
    }
  }); // prettier-ignore
});

it('every touch button works across its whole face, on small phones, at every size and for both hands', () => {
  for (const [width, side] of [[667, 0], [740, 0], [812, 44], [844, 47]] as const)
    for (const buttonSize of [0.8, 1, 1.25])
      for (const leftHanded of [false, true]) {
        const layout = arrange(width, 375, { left: side, right: side, bottom: 21 }, { ...DEFAULTS, buttonSize, leftHanded });
        expect(layout.stickTo - layout.stickFrom).toBeGreaterThan(150);
        for (const p of layout.pads)
          for (const dx of [-0.95, 0, 0.95]) {
            const r = new TouchReader();
            r.layout = layout;
            expect(r.update([{ id: 1, x: p.x + dx * p.r, y: p.y }]), `${width} ${buttonSize} ${leftHanded}`).toBe(p.bit);
          }
      }
}); // prettier-ignore

it('too much cologne cannot walk through a wall until it is worn down', () => {
  const t = defaultTuning();
  const w = world(STREET);
  Object.assign(w.run, { phase: 2, spawned: 99 });
  me(w).x = 300;
  w.zones.push({ id: 5, kind: ZONE.wall, owner: 0, x: 500, y: FLOOR, w: t.wall.width, h: t.wall.height, t: 60, life: 9000, hp: 40 });
  const f = spawnFoe(w, FOE.cologne, 540, FLOOR);
  let least = f.x;
  while (w.zones.some((z) => z.kind === ZONE.wall) && w.run.tick < 2000) {
    w.step([0, 0, 0, 0]);
    if (w.zones.some((z) => z.kind === ZONE.wall)) least = Math.min(least, f.x);
  }
  expect(least).toBeGreaterThan(500);
  expect(w.run.tick).toBeLessThan(2000);
  expect(me(w).act).toBe(ACT.free);
});
