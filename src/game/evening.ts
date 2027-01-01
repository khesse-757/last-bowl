import { DOORS, VERSION } from '../net/config';
import { GuestRoom, HOST_GONE, HOST_QUIET } from '../net/guestRoom';
import { HostRoom } from '../net/hostRoom';
import { LATE_NIGHT, LEVELS } from '../net/levels';
import type { Line } from '../net/line';
import { NoWay, openDoor, ring, type Door, type Trouble } from '../net/peer';
import type { Note, RoomState, Show } from '../net/talk';
import { HERO_NAMES } from '../ui/playerCard';
import { lobbyScreen } from '../ui/lobby';
import { togetherScreen, wordScreen } from '../ui/together';
import type { World } from '../sim/world';
import { BoothLife } from './boothLife';
import { readCode, ROOM_ALPHABET, ROOM_LENGTH, type CodeResult } from './codes';
import type { NetGame } from './session';
import { hereWith, linkTo, newCode, qrOf, share } from './share';
import type { Sheet } from '../render/sheet';

/** What the evening needs from the app. Everything else is its own business. */
export interface Stage {
  readonly sheets: Readonly<Record<string, Sheet>>;
  show: (screen: HTMLElement | null) => void;
  /** Lies over everything else: a break, a host who is away, a lost friend. */
  veil: (screen: HTMLElement | null) => void;
  title: () => void;
  secret: (what: CodeResult) => void;
  /** Looks at the booth. */
  booth: (world: World) => Promise<void>;
  /** The host starts a game. `made` is called as soon as its world is there, before the pictures have loaded. */
  play: (net: NetGame, room: number, part: number, crew: { heroes: number[]; robots: number[]; spice: number; from?: World }, made: (w: World) => void) => Promise<void>; // prettier-ignore
  /** A guest goes where the host is. */
  follow: (net: NetGame, room: number, how: 'new' | 'walk') => Promise<void>;
  present: (show: Show, host: boolean) => void;
  skipped: () => void;
  again: () => void;
  arrives: (seat: number, hero: number) => void;
  best: (wave: number, crew: number[]) => void;
  note: (text: string) => void;
  sound: (what: 'sits' | 'farts', hero: number) => void;
  settings: (back: () => void) => void;
  test: (back: () => void) => void;
  hero: () => number;
}

const TROUBLE: Record<Trouble | 'full' | 'version', [string, string]> = {
  nobody: ['Nobody at that table', 'No room has this code right now. Check the four letters with your friend.'],
  offline: ['No way to the shop', 'This device cannot reach the meeting place. Check your internet, then try again.'],
  blocked: ['So close', 'Your two networks cannot reach each other. Join the same Wi-Fi as your friend, then try again.'],
  taken: ['That table is taken', 'Somebody else has this code. Try again and you get a new one.'],
  full: ['The booth is full', 'Four people already sit here. Ask somebody to make room, then try again.'],
  version: ['There is a newer bowl', 'You and your friend have different versions. Tap to refresh.'],
};
const NOTES: Record<Note, string> = { joined: 'sits down', left: 'dropped out. A robot helps', back: 'is back' };
const KEY = 'lastbowl.seat';
/** A host who said that he looks away gets this long before somebody else may take over. */
const AWAY_LONG = 20000;
/** How long between two tries to find the others again. */
const RETRY = 700;

/** A few random letters, good for this tab only. They say which seat is yours when you come back, and nothing about you. */
function myself(): string {
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => (n % 36).toString(36)).join('');
  try {
    const old = sessionStorage.getItem(KEY);
    if (old) return old;
    const id = fresh();
    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return fresh();
  }
}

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
  private trouble(why: Trouble | 'full' | 'version'): void {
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

  async hostIt(): Promise<void> {
    this.wait('Setting the table', 'One moment.');
    for (let tries = 0; tries < 4; tries++) {
      this.code = newCode(ROOM_ALPHABET, ROOM_LENGTH);
      try {
        const door = await openDoor(this.code, 0, (line) => this.host?.accept(line));
        if (this.over) return door.close();
        this.door = door;
        const first = this.stage.hero();
        this.host = new HostRoom(this.me, this.people, VERSION, this.hostHooks(), [first, (first + 1) % 4]);
        this.host.tick(performance.now());
        history.replaceState(null, '', hereWith(this.code));
        return void this.toBooth();
      } catch (e) {
        if (this.over) return;
        if (!(e instanceof NoWay) || e.why !== 'taken') return this.trouble('offline');
      }
    }
    this.trouble('taken');
  }

  async joinIt(code: string): Promise<void> {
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
    this.loading = false;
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
  pause(on: boolean): void {
    if (this.host) this.host.pause(on, this.host.me);
    else this.guest?.say({ t: 'pause', on });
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
      const long = guest.quiet > AWAY_LONG;
      return this.veil(long ? 'away long' : 'away', 'Waiting for the host', 'The host looked away for a moment. It goes on right here afterwards.', long ? [goOn, leave] : [leave]); // prettier-ignore
    }
    if (state.pause >= 0) {
      const mine = this.seats.includes(state.pause);
      const ways = [...(mine ? [{ text: 'Go on', go: () => this.pause(false) }] : []), { text: 'Settings', go: () => this.stage.settings(() => this.stage.show(null)) }, leave]; // prettier-ignore
      return this.veil(`pause${state.pause}`, mine ? 'Ten seconds for you' : `${name(state.pause)} needs ten seconds`, 'It goes on by itself.', ways); // prettier-ignore
    }
    if (state.phase === 'play' && !state.running && !this.loading && !state.show) return this.veil('load', 'Almost there', 'Waiting for your friends.', []); // prettier-ignore
    this.veil('');
  }

  /** Once per step of the page, whatever is on the screen. */
  tick(): void {
    if (this.over) return;
    const now = performance.now();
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
