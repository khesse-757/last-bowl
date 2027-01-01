import { describe, expect, it } from 'vitest';
import { HostRoom } from '../../src/net/hostRoom';
import { CALM, ROUGH } from '../../src/net/line';
import { Rng } from '../../src/sim/rng';
import { BTN } from '../../src/sim/input';
import { House } from './house';

const A = 'aaaaaaaa';
const B = 'bbbbbbbb';
const C = 'cccccccc';

describe('an evening on a bad network', () => {
  it('four sit down, choose, get ready and play the same game', () => {
    const h = new House(ROUGH);
    const gs = [A, B, C].map((id) => h.join(id));
    h.pass(1500);
    expect(gs.map((g) => g.room.seats)).toEqual([[1], [2], [3]]);
    gs[0]!.room.say({ t: 'hero', seat: 1, hero: 0 });
    // not his own seat
    gs[0]!.room.say({ t: 'hero', seat: 2, hero: 0 });
    gs[1]!.room.say({ t: 'emote', seat: 2 });
    h.pass(1000);
    expect(h.host.state.seats.map((s) => s.hero)).toEqual([0, 0, 2, 3]);
    expect(gs[2]!.log).toContain('emote 2');
    h.play();
    for (const g of gs) {
      expect(g.room.runs).toBe(true);
      expect(g.room.guest!.ready).toBe(true);
      // ahead of the host in time, and in the same place
      const mine = g.room.guest!.show.heroes[g.room.seats[0]!]!;
      expect(Math.abs(mine.x - h.world!.heroes[g.room.seats[0]!]!.x)).toBeLessThan(40);
    }
  });

  it('the first frame is a real one, also when the game waits at step 0', () => {
    const h = new House(ROUGH);
    const g = h.join(A);
    h.pass(1000);
    h.host.ready(h.host.me, true);
    g.room.say({ t: 'ready', on: true });
    for (let n = 0; n < 400 && !g.room.guest?.last; n++) h.pass(17);
    expect(g.room.guest!.last!.tick).toBe(h.world!.run.tick);
    expect(g.room.guest!.show.heroes[0]!.x).toBeCloseTo(h.world!.heroes[0]!.x, 0);
    expect(g.room.guest!.show.run.wave).toBe(h.world!.run.wave);
  });

  it('somebody drops out: a robot within three seconds, and he gets his hero back', () => {
    const h = new House(ROUGH);
    const [a, b] = [h.join(A), h.join(B)];
    h.pass(1500);
    a.room.say({ t: 'hero', seat: 1, hero: 3 });
    h.pass(600);
    h.play();
    a.asleep = true;
    h.pass(3000);
    expect(h.host.robots).toContain(1);
    expect(h.log).toContain('left 3');
    expect(b.log).toContain('left 3');
    const again = h.join(A);
    h.pass(1500);
    expect(again.room.seats).toEqual([1]);
    expect(h.host.robots).not.toContain(1);
    expect(h.host.state.seats[1]!.hero).toBe(3);
    expect(again.room.runs && again.room.guest!.ready).toBe(true);
  });

  it('a late friend takes the place of a robot at once, and a fifth one hears that it is full', () => {
    const h = new House(ROUGH);
    h.join(A);
    h.pass(1000);
    h.play();
    const late = h.join(B);
    h.pass(1500);
    expect(late.room.seats).toEqual([2]);
    expect(h.host.robots).toEqual([3]);
    h.join(C);
    h.pass(1000);
    const five = h.join('dddddddd');
    h.pass(1000);
    expect(five.log).toEqual(['no full']);
  });

  it('two people leave one laptop, and a single friend can have one of their seats', () => {
    const h = new House(ROUGH);
    const pair = h.join(A, 2);
    h.join(B);
    h.pass(1200);
    h.play();
    pair.room.close();
    h.pass(1000);
    const one = h.join(C);
    h.pass(1500);
    // COACH's robot seat is taken already, so it is one of theirs
    expect(one.room.seats).toEqual([1]);
    expect(h.host.robots).toEqual([2]);
    // one of the two comes back alone
    const back = h.join(A, 1);
    h.pass(1500);
    expect(back.room.seats).toEqual([2]);
  });

  it('with no robots a late friend lands next to the others', () => {
    const h = new House(CALM);
    h.host.order({ robots: false });
    h.play();
    expect(h.host.heroes).toEqual([0, -1, -1, -1]);
    h.join(A);
    h.pass(200);
    expect(h.log).toContain('arrives 1');
  });

  it('two people on one device get two seats and one screen', () => {
    const h = new House(ROUGH, 2);
    const g = h.join(A, 2);
    h.pass(1200);
    expect(g.room.seats).toEqual([2, 3]);
    expect(h.host.pairs).toBe(0b11000011);
    expect(h.join(B).log).toEqual([]);
    h.pass(1000);
    expect(h.guests[1]!.log).toEqual(['no full']);
  });

  it('another version is sent home kindly', () => {
    const h = new House(CALM);
    const g = h.join(A, 1, 'v0');
    h.pass(200);
    expect(g.log).toEqual(['no version']);
  });

  it('a hidden host stops everybody, and it goes on afterwards', () => {
    const h = new House(ROUGH);
    const g = h.join(A);
    h.pass(1000);
    h.play();
    h.host.away(true);
    h.hostSleeps = true;
    h.pass(5000);
    expect(g.room.state!.hostAway).toBe(true);
    expect(g.room.runs).toBe(false);
    h.hostSleeps = false;
    h.host.tick(h.net.now);
    h.host.away(false);
    h.pass(1000);
    expect(g.room.runs).toBe(true);
    expect(h.log.filter((l) => l.startsWith('left'))).toEqual([]);
  });

  it('a break takes ten seconds, and the next one a minute', () => {
    const h = new House(ROUGH);
    const g = h.join(A);
    h.pass(1000);
    h.play();
    g.room.say({ t: 'pause', on: true });
    h.pass(1000);
    expect(h.host.state.pause).toBe(1);
    expect(g.room.runs).toBe(false);
    h.pass(9600);
    expect(g.room.runs).toBe(true);
    g.room.say({ t: 'pause', on: true });
    h.pass(1000);
    expect(h.host.state.pause).toBe(-1);
  });

  it('skipping needs everybody, or a host who means it', () => {
    const h = new House(ROUGH);
    const g = h.join(A);
    h.pass(1000);
    h.play();
    g.room.say({ t: 'skip' });
    h.pass(600);
    expect(g.room.state!.skip).toEqual([1, 2]);
    expect(h.log).not.toContain('skipped');
    h.host.vote(h.host.me);
    h.pass(500);
    expect(h.log).toContain('skipped');
    expect(g.log).toContain('skipped');
    h.host.vote(h.host.me, true);
    expect(h.log.filter((l) => l === 'skipped')).toHaveLength(2);
  });

  it('the host is gone: somebody else goes on with the same heroes, and the others find their seats', () => {
    const h = new House(ROUGH);
    const [a] = [h.join(A), h.join(B)];
    h.pass(1200);
    h.play();
    h.host.bye();
    h.pass(1000);
    expect(a.log.some((l) => l === 'bye' || l === 'lost')).toBe(true);
    const { before, saved } = a.room;
    expect(saved!.run.room).toBe(h.world!.run.room);
    expect(saved!.heroes.map((x) => x.kind)).toEqual(h.world!.heroes.map((x) => x.kind));
    const next = new House(ROUGH);
    next.host = HostRoom.after(before!, A, 1, 'v1', next.hooks(), 0);
    expect(next.host.seats).toEqual([1]);
    expect(next.host.robots).toEqual([0, 2, 3]);
    next.world = saved!;
    next.host.go(saved!.run.room, 'new', saved!);
    next.host.here();
    const g = next.join(B);
    next.pass(1500);
    expect(g.room.seats).toEqual([2]);
    expect(next.host.robots).toEqual([0, 3]);
    expect(g.room.runs).toBe(true);
  });
});

describe('somebody is gone, and the others play on', () => {
  it('everybody agrees who becomes the host, without asking anybody', () => {
    const h = new House(ROUGH);
    const gs = [A, B, C].map((id) => h.join(id));
    h.pass(1500);
    h.play();
    expect(gs.map((g) => g.room.rank)).toEqual([0, 1, 2]);
    // the first in line is gone as well
    gs[0]!.asleep = true;
    h.pass(4000);
    expect(gs.slice(1).map((g) => g.room.rank)).toEqual([0, 1]);
  });

  it('a silent host counts as gone after four seconds, one who looks away after six, and in the booth he gets half a minute', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(1500);
    h.host.away(true);
    h.pass(20000);
    expect(g.room.deserted).toBe(false);
    h.pass(11000);
    expect(g.room.deserted).toBe(true);
    h.host.away(false);
    h.pass(300);
    expect(g.room.deserted).toBe(false);
    h.play();
    h.host.away(true);
    h.pass(5000);
    expect(g.room.deserted).toBe(false);
    h.pass(1500);
    expect(g.room.deserted).toBe(true);
    h.host.away(false);
    h.pass(300);
    h.hostSleeps = true;
    h.pass(3500);
    expect(g.room.deserted).toBe(false);
    h.pass(1000);
    expect(g.room.deserted).toBe(true);
  });

  it('whoever leaves takes his break and his missing vote along', () => {
    const h = new House(CALM);
    const [a, b] = [h.join(A), h.join(B)];
    h.pass(1500);
    h.play();
    a.room.say({ t: 'pause', on: true });
    h.pass(200);
    expect(h.host.state.pause).toBe(1);
    h.host.vote(h.host.me);
    b.room.say({ t: 'skip' });
    h.pass(200);
    expect(h.log).not.toContain('skipped');
    a.room.say({ t: 'bye' });
    h.pass(200);
    expect(h.host.state.pause).toBe(-1);
    expect(h.log).toContain('skipped');
    expect(h.host.runs).toBe(true);
  });

  it('a host who opens the door but sends no game does not wipe out the one we have', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(1500);
    h.play();
    h.pass(1000);
    g.room.keep();
    const { tick } = g.room.saved!.run;
    h.hostSleeps = true;
    h.join(A, 1, 'v1', g.room);
    h.pass(1000);
    expect(g.room.state?.phase).toBe('play');
    expect(g.room.guest!.world()).toBeNull();
    g.room.keep();
    expect(g.room.saved?.run.tick).toBe(tick);
  });

  it('the game of a guest is whole enough to go on with', () => {
    const h = new House(ROUGH);
    const g = h.join(A);
    h.pass(1500);
    h.play();
    h.pass(3000);
    const w = g.room.guest!.world()!;
    expect(w.run.room).toBe(h.world!.run.room);
    expect(w.foes.length).toBeGreaterThanOrEqual(h.world!.foes.length - 1);
    for (let n = 0; n < 300; n++) w.step([0, 0, 0, 0]);
    expect(w.run.tick).toBeGreaterThan(300);
  });
});

describe('what the review found', () => {
  it('a network that stands still while a level starts does not take the level away', () => {
    for (const ms of [1000, 1500, 2500]) {
      const h = new House(ROUGH);
      // the street: at dinner nobody can walk
      h.host.order({ level: 9 });
      const g = h.join(A);
      h.pass(1500);
      h.host.ready(h.host.me, true);
      g.room.say({ t: 'ready', on: true });
      h.pass(2600);
      h.net.deadUntil = h.net.now + ms;
      h.pass(9000);
      const x = h.world!.heroes[1]!.x;
      g.holds = BTN.right;
      h.pass(1500);
      expect(h.world!.heroes[1]!.x - x).toBeGreaterThan(60);
    }
  });
  it('the last one who was not ready leaves, and it starts', () => {
    const h = new House(CALM);
    const [a, b] = [h.join(A), h.join(B)];
    h.pass(200);
    h.host.ready(h.host.me, true);
    a.room.say({ t: 'ready', on: true });
    h.pass(200);
    expect(h.host.state.phase).toBe('booth');
    b.room.close();
    h.pass(200);
    expect(h.host.state.phase).toBe('count');
  });
  it('pressing Ready again and again does not hold the countdown up', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(200);
    h.host.ready(h.host.me, true);
    for (let n = 0; n < 6; n++) {
      g.room.say({ t: 'ready', on: true });
      h.pass(1000);
    }
    expect(h.host.state.phase).toBe('play');
  });
  it('the same device as one person, then as two, then as one again: no seat is lost', () => {
    const h = new House(CALM);
    h.join(A);
    h.pass(200);
    h.join(A, 2);
    h.pass(200);
    expect(h.host.state.seats.filter((s) => s.who)).toHaveLength(3);
    h.join(A, 1);
    h.pass(200);
    expect(h.host.state.seats.filter((s) => s.who)).toHaveLength(2);
    expect(h.host.state.seats.filter((s) => s.away)).toHaveLength(0);
  });
  it('a newcomer leaves the seat of somebody who dropped out alone, while a robot has one', () => {
    const h = new House(ROUGH);
    const a = h.join(A);
    h.pass(1000);
    h.play();
    a.room.close();
    h.pass(1000);
    const b = h.join(B);
    h.pass(1000);
    expect(b.room.seats).toEqual([2]);
    const back = h.join(A);
    h.pass(1000);
    expect(back.room.seats).toEqual([1]);
  });
  it('hundreds of reconnects leave nothing behind', () => {
    const h = new House(CALM);
    h.join(A);
    h.pass(100);
    h.play();
    for (let n = 0; n < 200; n++) {
      h.join(A);
      h.pass(200);
      h.guests.shift();
    }
    expect(h.host.game!.far.size).toBe(1);
  });
  it('everybody goes home while somebody loads: another number, so he can tell', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(100);
    h.play();
    const { epoch } = h.host.state;
    h.host.home();
    h.pass(100);
    expect(g.room.state!.epoch).toBeGreaterThan(epoch);
    expect(g.room.state!.phase).toBe('booth');
  });
  it('a made up answer to a ping changes nothing', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(100);
    for (const at of ['-1000000', '-1e999', '1e999', '"x"']) g.line.onSure(`{"t":"pong","at":${at}}`);
    expect(g.room.trip).toBeLessThanOrEqual(700);
    h.play();
    expect(g.room.guest!.ready).toBe(true);
  });
  it('a host whose game stands still does not look alive', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(200);
    h.hostSleeps = true;
    h.pass(8000);
    expect(g.room.quiet).toBeGreaterThan(7000);
  });
  it('the same tab twice: the older one hears why and stops', () => {
    const h = new House(CALM);
    const a = h.join(A);
    h.pass(200);
    h.join(A);
    h.pass(200);
    expect(a.log).toContain('no twin');
    expect(h.host.state.seats.filter((s) => s.who)).toHaveLength(2);
    const host = h.join('hosthost');
    h.pass(200);
    expect(host.log).toContain('no twin');
  });
  it('a phone that lost its seat while it slept cannot touch the one who has it now', () => {
    const h = new House(CALM);
    const a = h.join(A);
    h.pass(200);
    a.asleep = true;
    h.pass(20000);
    expect(h.host.state.seats[1]!.who).toBe('');
    h.join(B);
    h.pass(200);
    a.asleep = false;
    a.room.say({ t: 'bye' });
    h.pass(500);
    expect(h.host.state.seats[1]!.who).not.toBe('');
    expect(h.host.state.seats[1]!.away).toBe(false);
  });
  it('the host hears about another version as well', () => {
    const h = new House(CALM);
    h.join(A, 1, 'v2');
    h.pass(100);
    expect(h.log).toContain('other version');
  });
});

describe('somebody means harm', () => {
  it('knowing what the others see of a friend does not get you his seat', () => {
    const h = new House(CALM);
    h.join(A);
    h.pass(100);
    const { who } = h.host.state.seats[1]!;
    expect(who).not.toContain(A);
    const thief = h.join(who.padEnd(8, '0').slice(0, 16));
    h.pass(200);
    expect(thief.room.seats).not.toEqual([1]);
  });

  it('nobody else can press Skip, and nobody moves another hero', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(100);
    h.play();
    const x = h.world!.heroes[0]!.x;
    g.holds = 0xffff;
    h.pass(500);
    expect(h.world!.heroes[0]!.held).toBe(0);
    expect(Math.abs(h.world!.heroes[0]!.x - x)).toBeLessThan(60);
    expect(BTN.skip).toBeGreaterThan(0);
  });

  it('thousands of broken messages later the game still runs', () => {
    const h = new House(CALM);
    const g = h.join(A);
    h.pass(100);
    h.play();
    const rng = new Rng(9);
    const good = [
      '{"t":"hi"}',
      '{"t":"hero","seat":1e9}',
      '{"t":"__proto__"}',
      '[]',
      'null',
      '{"t":"here","epoch":-1}',
      '{"t":"pause","on":"x"}',
      `{"t":"ping","at":1e999}`,
    ];
    for (let n = 0; n < 4000; n++) {
      const text = good[n % good.length]!;
      g.line.sure(n % 3 ? text : text.slice(0, rng.int(0, text.length)));
      g.line.fast(Uint8Array.from({ length: rng.int(0, 60) }, () => rng.int(0, 255)));
      if (n % 20 === 0) h.pass(17);
    }
    h.pass(1500);
    const before = h.world!.run.tick;
    h.pass(500);
    expect(h.world!.run.tick).toBeGreaterThan(before + 20);
    for (const o of h.world!.heroes) expect(Number.isFinite(o.x + o.y)).toBe(true);
  });
});
