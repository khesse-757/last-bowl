import { standBelow } from './body';
import { alive, hitFoe } from './combat';
import { wakeInk } from './ink';
import { addSpecial, helped } from './special';
import { statsOf } from './stats';
import { callCar } from './spider';
import { ACT, HERO, ZONE, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Half a meter of gas does the hero's helping move. */
export function trySupport(w: World, i: number): boolean {
  const h = w.heroes[i] as Hero;
  if (!h.supportBuf) return false;
  h.supportBuf = 0;
  if (h.gas < w.tune.gas.supportCost) {
    w.emit('toot', h.x, h.y - 14, i);
    return false;
  }
  begin(w, i);
  return true;
}

function begin(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  h.act = ACT.support;
  h.t = 0;
  h.gas -= w.tune.gas.supportCost;
  if (h.kind === HERO.jarl) w.emit('laugh', h.x, h.y - 24, i, 0);
}

export function stepSupport(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  if (h.kind === HERO.jarl) laugh(w, i, h);
  else if (h.kind === HERO.spider) callCar(w, i, h);
  else if (h.kind === HERO.ink) wakeInk(w, i, h);
  else camp(w, i, h);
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
    w.heroes.forEach((o, who) => {
      // the last and widest laugh is the one that helps
      if (n < 3 || !o.on || o.act === ACT.down || Math.abs(o.x - h.x) >= reach) return;
      if (!o.shieldT) helped(w, i, who, 'shield');
      o.shieldT = steps(t.shieldMs);
    });
  }
  if (h.t >= last) h.act = ACT.free;
}

/** Cozy Camp: a lantern, a blanket and a low table. Nobody rushes in here. */
function camp(w: World, i: number, h: Hero): void {
  if (h.t === 6) {
    const c = w.tune.camp;
    // called in the air, it is pitched on whatever is below him
    const y = standBelow(w, h.x, h.y);
    w.zones = w.zones.filter((z) => z.kind !== ZONE.camp || z.owner !== i);
    w.zones.push({ id: w.id(), kind: ZONE.camp, owner: i, x: h.x, y, w: c.radius * 2, h: 70, t: 0, life: steps(c.lastMs), hp: 1 });
    w.fog.punch(h.x, y - 24, c.radius * 1.3, 1);
    w.emit('camp', h.x, y, i);
    w.heroes.forEach((o, n) => {
      if (!o.on || o.act === ACT.down || Math.abs(o.x - h.x) > c.radius || Math.abs(o.y - y) > 70) return;
      const healed = Math.min(statsOf(w.tune, o.kind).health - o.hp, c.healNow * (n === i ? c.own : 1));
      o.hp += healed;
      if (n !== i) addSpecial(w, i, healed * w.tune.special.perHeal);
      if (healed > 0) w.emit('heal', o.x, o.y - 30, n, healed);
    });
  }
  if (h.t >= 16) h.act = ACT.free;
}
