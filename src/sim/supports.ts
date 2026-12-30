import { alive, hitFoe } from './combat';
import { wakeInk } from './ink';
import { BTN } from './input';
import { callCar } from './spider';
import { ACT, HERO, ZONE, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Half a meter does the hero's big move. A full one can become The Big One if everybody holds on. */
export function trySupport(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  // still holding when the meter is full counts, even if the press came in the middle of a swing
  const holding = h.gas >= 99.5 && (bits & BTN.support) > 0;
  if (!h.supportBuf && !holding) return false;
  if (h.gas < w.tune.gas.supportCost) {
    h.supportBuf = 0;
    w.emit('toot', h.x, h.y - 14, i);
    return false;
  }
  h.supportBuf = h.t = 0;
  if (holding) {
    h.act = ACT.charge;
    w.emit('charge', h.x, h.y, i);
  } else begin(w, i);
  return true;
}

function begin(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  h.act = ACT.support;
  h.t = 0;
  h.gas -= w.tune.gas.supportCost;
  if (h.kind === HERO.jarl) w.emit('laugh', h.x, h.y - 24, i, 0);
}

export function stepSupport(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (h.act === ACT.charge) return charge(w, i, bits);
  if (h.kind === HERO.jarl) laugh(w, i, h);
  else if (h.kind === HERO.spider) callCar(w, i, h);
  else if (h.kind === HERO.ink) wakeInk(w, i, h);
  else camp(w, i, h);
}

/** Everyone still standing has to be full and holding. Let go early and you get your normal support. */
function charge(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (!(bits & BTN.support)) return begin(w, i);
  const standing = w.heroes.filter((o) => o.on && o.act !== ACT.down);
  const need = steps(w.tune.bigOne.holdMs);
  if (standing.every((o) => o.act === ACT.charge && o.t >= need)) bigOne(w, standing);
  else if (h.t > 240) begin(w, i);
}

function bigOne(w: World, crew: Hero[]): void {
  const t = w.tune.bigOne;
  for (const h of crew) {
    h.gas = 0;
    h.act = ACT.free;
    h.safe = 60;
    h.freeze = steps(t.freezeMs);
    h.boostT = 0;
    const i = w.heroes.indexOf(h);
    for (let n = 0; n < 26; n++) {
      const a = (n / 26) * Math.PI * 2;
      const v = 2 + w.rng.next() * 6;
      w.gas.emit(h.x, h.y - 20, Math.cos(a) * v * 1.7, Math.min(1, Math.sin(a) * v * 0.8), h.kind, 1.25, i, 1.5);
    }
    w.fog.punch(h.x, h.y - 40, 420, 1);
    w.emit('bigone', h.x, h.y - 20, i, t.shake);
  }
  for (const f of w.foes) {
    const dir = Math.sign(f.x - (crew[0]?.x ?? 0)) || 1;
    hitFoe(w, f, {
      damage: t.damage,
      dir,
      push: 260,
      lift: 300,
      stunMs: 1200,
      who: w.heroes.indexOf(crew[0] as Hero),
      from: 'support',
      freezeMs: t.freezeMs,
    });
  }
  w.zones = w.zones.filter((z) => z.kind !== ZONE.scent);
}

/** Belly Laugh: three rings, each wider than the last. Friends in earshot get a shield. */
function laugh(w: World, i: number, h: Hero): void {
  const t = w.tune.laugh;
  const last = steps(t.lastMs);
  for (let n = 1; n <= 3; n++) {
    if (h.t !== Math.round((last * n) / 3.6)) continue;
    const reach = (t.radius * (n + 0.6)) / 3.6;
    w.emit('laugh', h.x, h.y - 24, i, reach);
    w.emit('shake', h.x, h.y, i, t.shake * (0.5 + n / 6), h.face);
    w.fog.punch(h.x, h.y - 24, reach, 0.9);
    for (const f of w.foes) {
      const dx = f.x - h.x;
      if (Math.abs(dx) > reach || Math.abs(f.y - h.y) > reach * 0.8 || !alive(f)) continue;
      hitFoe(w, f, {
        damage: t.damage,
        dir: Math.sign(dx) || 1,
        push: t.push,
        lift: t.lift,
        stunMs: 600,
        who: i,
        from: 'support',
        freezeMs: 50,
      });
    }
    w.zones = w.zones.filter((z) => z.kind !== ZONE.scent || Math.abs(z.x - h.x) > reach);
    for (const o of w.heroes) if (o.on && o.act !== ACT.down && Math.abs(o.x - h.x) < reach) o.shieldT = steps(t.shieldMs);
  }
  if (h.t >= last) h.act = ACT.free;
}

/** Cozy Camp: a lantern, a blanket and a low table. Nobody rushes in here. */
function camp(w: World, i: number, h: Hero): void {
  if (h.t === 14) {
    const c = w.tune.camp;
    w.zones = w.zones.filter((z) => z.kind !== ZONE.camp || z.owner !== i);
    w.zones.push({ id: w.id(), kind: ZONE.camp, owner: i, x: h.x, y: h.y, w: c.radius * 2, h: 70, t: 0, life: steps(c.lastMs), hp: 1 });
    w.fog.punch(h.x, h.y - 24, c.radius * 1.3, 1);
    w.emit('camp', h.x, h.y, i);
  }
  if (h.t >= 26) h.act = ACT.free;
}
