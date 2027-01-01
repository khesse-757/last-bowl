import { DOORS, VERSION } from '../net/config';
import { GuestRoom, HOST_GONE, HOST_QUIET } from '../net/guestRoom';
import { HostRoom } from '../net/hostRoom';
import { LATE_NIGHT, LEVELS } from '../net/levels';
import type { Line } from '../net/line';
import { NoWay, openDoor, ring, type Door, type Trouble } from '../net/peer';
import type { Note, Refusal, RoomState, Show } from '../net/talk';
import { HERO_NAMES } from '../ui/playerCard';
import { lobbyScreen } from '../ui/lobby';
import { togetherScreen, wordScreen } from '../ui/together';
import type { World } from '../sim/world';
import { BoothLife } from './boothLife';
import { readCode, ROOM_ALPHABET, ROOM_LENGTH } from './codes';
import { AWAY_LONG, keepTable, myself, myTable, NOTES, RETRY, TROUBLE, type Stage } from './eveningParts';
import type { NetGame } from './session';
import { hereWith, linkTo, newCode, qrOf, share } from './share';

/** Playing together, from Host or Join until somebody leaves. Loaded only when somebody asks for it. */
export class Evening {
  host: HostRoom | null = null;
  guest: GuestRoom | null = null;
  code = '';
  private people = 1;
  private door: Door | null = null;
  private doorAt = 0;
  private hangUp: (() => void) | null = null;
  private readonly me = myself();
  private readonly booth: BoothLife;
  private lobby: ReturnType<typeof lobbyScreen> | null = null;
  private veiled = '';
  /** The line is gone, since when, and when to ring again. */
  private lost = 0;
  private retry = 0;
  private ringing = false;
  private still = 0;
  private over = false;
  private loading = false;
  private showed = 0;
  /** Settings lie open during a break. */
  private aside = false;
  /** When this device last had a break, and when it asked for one. */
  private broke = -Infinity;
  private asked = 0;
  private awayAt = 0;
  private ticked = 0;
  /** This host may have been gone for so long that the others sit somewhere else. */
  private seeks = false;
  private seekAt = 0;
  /** Somebody with another version was at the door: 1 is to be said, 2 was said. */
  private differs = 0;
  /** Said once in an evening, not at every dinner. */
  private hinted = false;

  constructor(private readonly stage: Stage) {
    this.booth = new BoothLife((what, hero) => this.inBooth && stage.sound(what, hero));
  }

  // ---- getting together

  menu(word = '', news = ''): void {
    this.stage.veil(null);
    this.stage.show(
      togetherScreen(
        {
          host: () => void this.hostIt(),
          join: (w) => this.enter(w),
          test: () => this.stage.test(() => this.menu()),
          back: () => this.leave(),
          people: (n) => (this.people = n),
        },
        this.people,
        word,
        news,
      ),
    );
  }

  /** Whatever somebody typed into the box. */
  enter(word: string): void {
    const what = readCode(word);
    if (what.kind === 'room') return void this.joinIt(what.room);
    if (what.kind === 'unknown') return this.menu(word, 'No such code. Four letters, or a secret word.');
    this.over = true;
    this.stage.secret(what);
  }

  private wait(title: string, text: string): void {
    this.stage.show(wordScreen(title, text, [{ text: 'Cancel', go: () => this.leave() }], true));
  }
  /** One sentence, and one button that helps. */
  private trouble(why: Trouble | Refusal): void {
    const [title, text] = TROUBLE[why];
    const menu = () => this.menu(this.code);
    const way =
      why === 'version'
        ? { text: 'Refresh', go: () => location.reload() }
        : why === 'blocked'
          ? { text: 'Test my connection', go: () => this.stage.test(menu) }
          : { text: why === 'nobody' ? 'Type it again' : 'Try again', go: menu };
    this.stage.show(wordScreen(title, text, [way]));
  }

  /** `same` is the code from before a refresh. His old door may need a moment to shut. */
  async hostIt(same = ''): Promise<void> {
    this.wait('Setting the table', 'One moment.');
    for (let tries = 0; tries < 6; tries++) {
      const again = same && tries < 3;
      this.code = again ? same : newCode(ROOM_ALPHABET, ROOM_LENGTH);
      try {
        const door = await openDoor(this.code, 0, (line) => this.host?.accept(line));
        if (this.over) return door.close();
        this.door = door;
        this.doorAt = 0;
        const first = this.stage.hero();
        this.host = new HostRoom(this.me, this.people, VERSION, this.hostHooks(), [first, (first + 1) % 4]);
        this.host.tick(performance.now());
        history.replaceState(null, '', hereWith(this.code));
        return void this.toBooth();
      } catch (e) {
        if (this.over) return;
        if (!(e instanceof NoWay) || e.why !== 'taken') return this.trouble('offline');
        if (again) await new Promise((go) => setTimeout(go, 1500));
        if (this.over) return;
      }
    }
    this.trouble('taken');
  }

  async joinIt(code: string): Promise<void> {
    const people = myTable(code);
    if (people) {
      this.people = people;
      return this.hostIt(code);
    }
    this.code = code;
    this.wait(code, 'Looking for your friends.');
    try {
      // two networks sometimes miss each other the first time. Once more, before anybody hears that it does not work
      const found = await ring(code).catch((e: unknown) => {
        if (this.over || !(e instanceof NoWay) || e.why !== 'blocked') throw e;
        return ring(code);
      });
      if (this.over) return found.hangUp();
      this.comeIn(found);
    } catch (e) {
      if (!this.over) this.trouble(e instanceof NoWay ? e.why : 'offline');
    }
  }

  private comeIn({ line, door, hangUp }: { line: Line; door: number; hangUp: () => void }): void {
    this.hangUp?.();
    this.hangUp = hangUp;
    this.doorAt = door;
    this.lost = 0;
    this.guest ??= new GuestRoom(this.me, this.people, VERSION, {
      changed: (was) => this.changed(was),
      note: (what, hero) => this.note(what, hero),
      emote: (seat) => this.booth.emote(seat),
      skipped: () => this.stage.skipped(),
      best: (wave, crew) => this.stage.best(wave, crew),
      refused: (why) => {
        this.guest = null;
        this.stage.veil(null);
        this.trouble(why);
      },
      lost: () => this.losing(),
    });
    this.guest.tick(performance.now());
    this.guest.connect(line);
    history.replaceState(null, '', hereWith(this.code));
  }

  // ---- how things are

  get state(): RoomState | null {
    return this.host?.state ?? this.guest?.state ?? null;
  }
  get seats(): readonly number[] {
    return this.host?.seats ?? this.guest?.seats ?? [];
  }
  get net(): NetGame {
    return { host: this.host ?? undefined, guest: this.guest?.guest ?? undefined, seats: this.seats };
  }
  /** The world may move. */
  get runs(): boolean {
    return !this.loading && !this.lost && !!(this.host?.runs ?? this.guest?.runs);
  }
  get inBooth(): boolean {
    const { state } = this;
    return !!state && state.phase !== 'play';
  }
  /** One line for the overlay behind `?net` and `?debug`. */
  get stats(): string {
    const g = this.guest?.guest;
    if (g) return `${Math.round(this.guest!.trip)} ms there and back, ${Math.round(g.loss * 100)}% lost, ${g.pace.early} early, ${g.size} bytes (most ${g.biggest}), last fix ${g.fix.toFixed(1)} px, ${g.bigFixes} big`; // prettier-ignore
    return this.host
      ? this.host.fars.map((f) => `${f.size} bytes (most ${f.biggest}), ${f.waited} waited`).join(' | ') || 'nobody here yet'
      : '';
  }

  private note(what: Note, hero: number): void {
    const text = `${HERO_NAMES[hero] ?? ''} ${NOTES[what]}.`;
    this.stage.note(text);
    this.lobby?.news(text);
  }

  // ---- the booth

  private async toBooth(): Promise<void> {
    this.loading = this.aside = false;
    this.veil('');
    const s = this.state!;
    this.booth.seat(s.seats, s.robots);
    await this.stage.booth(this.booth.world);
    if (this.over || !this.inBooth) return;
    const { host, guest } = this;
    this.lobby = lobbyScreen(this.code, this.stage.sheets, !!host, qrOf(linkTo(this.code)), {
      share: () => void share(linkTo(this.code), this.code).then((text) => text && this.lobby?.news(text)),
      hero: (seat, hero) => (host ? host.hero(seat, hero) : guest!.say({ t: 'hero', seat, hero })),
      emote: (seat) => (host ? host.emote(seat) : guest!.say({ t: 'emote', seat })),
      ready: (on) => (host ? host.ready(host.me, on) : guest!.say({ t: 'ready', on })),
      order: (what) => host?.order(what),
      leave: () => this.leave(),
    });
    this.stage.show(this.lobby.root);
    if (host && !this.hinted && matchMedia('(pointer: coarse)').matches)
      this.lobby.news('A laptop is the best host. A phone that locks holds everybody up.');
    this.hinted = true;
    this.paint();
  }
  private paint(): void {
    const { state } = this;
    if (!state || !this.inBooth) return;
    this.booth.seat(state.seats, state.robots);
    this.lobby?.update(state, this.seats, this.host?.countLeft ?? 3000);
  }

  // ---- the host

  private hostHooks() {
    return {
      changed: () => this.paint(),
      note: (what: Note, hero: number) => this.note(what, hero),
      emote: (seat: number) => this.booth.emote(seat),
      skipped: () => this.stage.skipped(),
      go: () => void this.start(),
      again: () => this.stage.again(),
      arrives: (seat: number, hero: number) => this.stage.arrives(seat, hero),
      otherVersion: () => {
        if (!this.differs) this.stage.note('A friend has another version. Refresh at the booth.');
        this.differs ||= 1;
      },
    };
  }
  /** Everybody was ready. `from` is the game of a host who is gone. */
  private async start(from?: World): Promise<void> {
    const host = this.host!;
    const level = LEVELS[host.state.level]!;
    const [room, part] = from ? [from.run.room, 0] : [level.room, level.part];
    this.lobby = null;
    this.loading = true;
    await this.stage.play(this.net, room, part, { heroes: host.heroes, robots: host.robots, spice: host.state.spice, from }, (w) => host.go(room, 'new', w)); // prettier-ignore
    this.loading = false;
    if (this.over || this.host !== host) return;
    if (!from && host.state.level === 0) {
      host.show('story');
      this.stage.present(host.state.show!, true);
    }
    host.here();
  }
  /** The host went on to the next place, and everybody comes along. */
  went(w: World): void {
    this.host?.go(w.run.room, 'walk', w);
  }
  /** This device stands where the game goes on. */
  arrived(): void {
    if (this.host) this.host.here();
    else if (this.guest?.state) this.guest.say({ t: 'here', epoch: this.guest.state.epoch });
  }
  show(what: Show['what'] | null, data?: unknown): void {
    this.aside = false;
    this.host?.show(what, data);
    if (what && what !== 'story') this.showed = this.host?.state.show?.n ?? 0;
  }
  /** Back to the table, all of us. */
  home(): void {
    this.host?.home();
    void this.toBooth();
  }

  // ---- a guest

  private changed(was: RoomState | null): void {
    const g = this.guest!;
    const s = g.state!;
    if (s.phase !== 'play') {
      if (!was || was.phase === 'play' || !this.lobby) void this.toBooth();
      else this.paint();
      return;
    }
    if (!was || was.phase !== 'play' || was.epoch !== s.epoch) void this.load(s, was?.phase === 'play' ? s.how : 'new');
    else if (!this.loading) this.present(s);
  }
  private async load(s: RoomState, how: 'new' | 'walk'): Promise<void> {
    this.lobby = null;
    this.loading = true;
    this.aside = false;
    this.showed = 0;
    const { epoch } = s;
    await this.stage.follow(this.net, s.room, how);
    const now = this.guest?.state;
    if (this.over || !now || now.epoch !== epoch) return;
    this.loading = false;
    if (how === 'new') this.arrived();
    this.present(now);
  }
  private present(s: RoomState): void {
    if ((s.show?.n ?? 0) === this.showed) return;
    const old = this.showed;
    this.aside = false;
    this.showed = s.show?.n ?? 0;
    if (s.show) this.stage.present(s.show, false);
    else if (old) this.stage.show(null);
  }

  // ---- what everybody has a say in

  skip(): void {
    if (this.host) this.host.vote(this.host.me);
    else this.guest?.say({ t: 'skip' });
  }
  again(): void {
    if (this.host) this.stage.again();
    else this.guest?.say({ t: 'again' });
  }
  /** The pause button. Ten seconds for everybody, or only a small menu when this device just had them. */
  pause(on: boolean): void {
    const now = performance.now();
    if (on && now - this.broke < 60000) return this.small();
    if (on) this.asked = now;
    if (this.host) this.host.pause(on, this.host.me);
    else this.guest?.say({ t: 'pause', on });
  }
  /** Settings and the way out, while the others play on. */
  private small(): void {
    this.asked = 0;
    const back = () => this.stage.show(null);
    this.stage.show(wordScreen('The game goes on', 'One break a minute, and you had yours. Your hero waits.', [{ text: 'Back', go: back }, { text: 'Settings', go: () => this.stage.settings(back) }, ...this.out()])); // prettier-ignore
  }
  /** Ways out of a game. Only the host can take everybody back to the table. */
  private out(): { text: string; go: () => void }[] {
    const leave = { text: 'Leave', go: () => this.leave() };
    return this.host ? [{ text: 'To the booth', go: () => this.home() }, leave] : [leave];
  }
  /** The page closes. Whoever says so saves his friends the waiting. */
  closing(): void {
    this.host?.bye();
    this.guest?.say({ t: 'bye' });
  }
  /** The page is hidden, or the phone is locked. Said at once, because afterwards nothing runs any more. */
  hidden(on: boolean): void {
    this.host?.away(on);
  }

  // ---- when somebody is gone

  private losing(): void {
    this.lost ||= performance.now();
    this.retry = this.lost + 300;
  }
  /** Ring at every door until somebody opens. */
  private async find(): Promise<void> {
    if (this.ringing) return;
    this.ringing = true;
    try {
      const found = await ring(this.code);
      if (this.over || this.host) found.hangUp();
      else this.comeIn(found);
    } catch {
      this.retry = performance.now() + RETRY;
    } finally {
      this.ringing = false;
    }
  }
  /** This host slept, or all his friends are gone. If one of them opened another door, sit down there: one code, one table. */
  private async elsewhere(): Promise<void> {
    const { host } = this;
    if (this.ringing || !host) return;
    this.ringing = true;
    try {
      const doors = DOORS.filter((d) => d !== this.doorAt);
      const found = await ring(this.code, doors);
      if (this.over || this.host !== host) return found.hangUp();
      host.bye();
      this.door?.close();
      this.host = this.door = this.lobby = null;
      this.seeks = false;
      this.veil('wait', 'One moment', 'Your friends play on at another table. You sit down with them.');
      this.comeIn(found);
    } catch (e) {
      this.seekAt = performance.now() + 10000;
      if (e instanceof NoWay && e.why === 'nobody') this.seeks = false;
    } finally {
      this.ringing = false;
    }
  }
  /** Somebody has to cook. If a friend was faster, sit down at his table. */
  private async takeOver(): Promise<void> {
    const g = this.guest;
    g?.keep();
    const state = g?.state ?? g?.before;
    const world = g?.saved ?? null;
    if (!g || !state || this.host) return this.leave();
    this.veil('wait', 'One moment', 'You are the host now.', []);
    const doors = DOORS.filter((d) => d !== this.doorAt);
    for (const d of [...doors, this.doorAt]) {
      try {
        const door = await openDoor(this.code, d, (line) => this.host?.accept(line));
        if (this.over) return door.close();
        this.door = door;
        this.doorAt = d;
        g.close();
        this.guest = null;
        this.lost = 0;
        this.host = HostRoom.after(state, this.me, this.people, VERSION, this.hostHooks(), performance.now());
        this.veil('');
        if (state.phase === 'play' && world) return void this.start(world);
        return void this.toBooth();
      } catch (e) {
        if (this.over) return;
        // a friend was faster. Then it is dinner at his place
        if (e instanceof NoWay && e.why === 'taken') {
          try {
            return this.comeIn(await ring(this.code, [d]));
          } catch {
            // an old door that has not shut yet: take the next one
          }
        }
      }
    }
    this.veil('');
    this.trouble('offline');
  }

  /** What lies over the game right now. The same one is not laid twice. */
  private veil(key: string, title = '', text = '', ways: readonly { text: string; go: () => void }[] = []): void {
    if (this.veiled === key) return;
    this.veiled = key;
    this.stage.veil(key ? wordScreen(title, text, ways, !ways.length) : null);
  }

  private look(now: number): void {
    const { state, guest } = this;
    const leave = { text: 'Leave', go: () => this.leave() };
    const goOn = { text: 'Keep going', go: () => void this.takeOver() };
    if (this.lost || (guest && !state?.hostAway && guest.quiet > HOST_GONE)) {
      if (this.veiled === 'wait') return;
      // give the line a moment to come back by itself
      const gone = (!this.lost || now - this.lost > 2500) && !!(state ?? guest?.before);
      if (!gone) return this.veil('lost', 'Looking for the others', 'The line went quiet.', [leave]);
      return this.veil('gone', 'Keep going?', 'The host is gone. One of you can take over, and everybody starts at the last checkpoint.', [goOn, leave]); // prettier-ignore
    }
    if (!state) return;
    const name = (i: number) => HERO_NAMES[state.seats[i]?.hero ?? 0] ?? '';
    if (guest && (state.hostAway || guest.quiet > HOST_QUIET)) {
      if (state.hostAway) this.awayAt ||= now;
      const long = guest.quiet > AWAY_LONG || (!!this.awayAt && now - this.awayAt > AWAY_LONG);
      return this.veil(long ? 'away long' : 'away', 'Waiting for the host', 'The host looked away for a moment. It goes on right here afterwards.', long ? [goOn, leave] : [leave]); // prettier-ignore
    }
    this.awayAt = 0;
    if (this.differs === 1 && this.inBooth) {
      const refresh = () => {
        keepTable(this.code, this.people);
        location.reload();
      };
      return this.veil('version', 'There is a newer bowl', 'A friend has another version. Tap to refresh. Your code stays the same.', [{ text: 'Refresh', go: refresh }, { text: 'Not now', go: () => (this.differs = 2) }]); // prettier-ignore
    }
    if (this.aside) {
      if (state.pause >= 0) return this.veil('');
      // the break is over, so the settings are as well
      this.aside = false;
      this.stage.show(null);
    }
    if (state.pause >= 0) {
      const mine = this.seats.includes(state.pause);
      if (mine && this.veiled !== `pause${state.pause}`) this.broke = this.broke > now - 12000 ? this.broke : now;
      this.asked = 0;
      const settings = () => {
        this.aside = true;
        this.stage.settings(() => {
          this.aside = false;
          this.stage.show(null);
        });
      };
      const ways = [...(mine ? [{ text: 'Go on', go: () => this.pause(false) }] : []), { text: 'Settings', go: settings }, ...this.out()]; // prettier-ignore
      return this.veil(`pause${state.pause}`, mine ? 'Ten seconds for you' : `${name(state.pause)} needs ten seconds`, 'It goes on by itself.', ways); // prettier-ignore
    }
    if (state.phase === 'play' && !state.running && !this.loading && !state.show) return this.veil('load', 'Almost there', 'Waiting for your friends.', []); // prettier-ignore
    this.veil('');
    // asked for a break, and the host did not give one
    if (this.asked && now - this.asked > 1200) this.small();
  }

  /** Once per step of the page, whatever is on the screen. */
  tick(): void {
    if (this.over) return;
    const now = performance.now();
    if (this.host && this.ticked && now - this.ticked > HOST_GONE) this.seeks = true;
    this.ticked = now;
    this.host?.tick(now);
    this.guest?.tick(now);
    const { state } = this;
    if (this.inBooth) {
      this.booth.step();
      if (state?.phase === 'count') this.paint();
    }
    // everybody should see where he is, also while the game waits
    if (this.host?.game && !this.runs && now - this.still > 100) {
      this.still = now;
      this.host.game.still();
    }
    if (this.guest?.guest && !this.runs) this.guest.guest.wait();
    if (this.guest && !this.lost && !this.guest.connected && state) this.losing();
    if (this.lost && now > this.retry && !this.ringing && !this.host) void this.find();
    if (this.host && (this.seeks || this.host.alone) && now > this.seekAt && !this.loading) void this.elsewhere();
    this.look(now);
  }
  get boothEvents(): World {
    return this.booth.world;
  }
  /** Late Night asks for more than one screen of it. */
  get lateNight(): boolean {
    return this.state?.level === LATE_NIGHT;
  }

  leave(): void {
    if (this.over) return;
    this.over = true;
    this.guest?.say({ t: 'bye' });
    this.host?.bye();
    this.guest?.close();
    this.door?.close();
    const { hangUp } = this;
    setTimeout(() => hangUp?.(), 300);
    history.replaceState(null, '', location.pathname + location.search);
    this.stage.veil(null);
    this.stage.title();
  }
}
