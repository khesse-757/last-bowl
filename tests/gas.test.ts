import { describe, expect, it } from 'vitest';
import { FogHoles } from '../src/sim/fog';
import { GAS, GasField, strength } from '../src/sim/gas';
import { Rng } from '../src/sim/rng';

const cloud = (seed: number) => {
  const gas = new GasField(new Rng(seed));
  for (let i = 0; i < 6; i++) gas.emit(100, 100, 1, 0, 0);
  return gas;
};

describe('gas', () => {
  it('gives the same cloud for the same seed', () => {
    const [a, b] = [cloud(5), cloud(5)];
    for (let i = 0; i < 40; i++) {
      a.step();
      b.step();
    }
    expect(a.puffs).toEqual(b.puffs);
  });

  it('always clears in the end, and never grows past its limit', () => {
    const gas = cloud(1);
    for (let i = 0; i < 300; i++) gas.emit(0, 0, 0, 0, 1);
    expect(gas.puffs.length).toBe(GAS.maxPuffs);
    for (let i = 0; i <= GAS.life.max; i++) gas.step();
    expect(gas.puffs).toHaveLength(0);
  });

  it('keeps strength between 0 and 1', () => {
    const gas = cloud(3);
    for (let i = 0; i < 120; i++) {
      gas.step();
      for (const p of gas.puffs) {
        expect(strength(p)).toBeGreaterThanOrEqual(0);
        expect(strength(p)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('fog', () => {
  it('opens where gas is, stays shut elsewhere, and creeps back', () => {
    const fog = new FogHoles(960, 270);
    const gas = cloud(2);
    for (let i = 0; i < 60; i++) {
      gas.step();
      fog.step(gas.puffs);
    }
    expect(fog.at(110, 100)).toBeGreaterThan(0.8);
    expect(fog.at(600, 100)).toBe(0);
    for (let i = 0; i < 900; i++) fog.step([]);
    expect(fog.at(110, 100)).toBe(0);
  });

  it('wraps around the street', () => {
    const fog = new FogHoles(960, 270);
    fog.punch(-4, 100, 30, 1);
    expect(fog.at(956, 100)).toBeGreaterThan(0.5);
    expect(fog.at(-4, 100)).toBe(fog.at(956, 100));
  });
});
