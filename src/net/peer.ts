import { Peer, type DataConnection, type PeerOptions } from 'peerjs';
import { DOORS, ICE, meetingFrom, peerId, RELAY } from './config';
import type { Line } from './line';
import { inWeather, weatherFrom } from './weather';

/** Why it did not work: nobody has that code, the meeting server cannot be reached, the two networks cannot reach each other, or the code is in use. */
export type Trouble = 'nobody' | 'offline' | 'blocked' | 'taken';
export class NoWay extends Error {
  constructor(readonly why: Trouble) {
    super(why);
  }
}
const OPENS = 8000;
const CONNECTS = 12000;
/** More than this waiting to go out means the network is full. New pictures are better than old ones. */
const FULL = 24000;

/** Our own relay, if there is one: it gives out a password that is good for this evening. */
async function iceServers(): Promise<RTCIceServer[]> {
  if (!RELAY) return [...ICE];
  try {
    const answer = await fetch(RELAY, { method: 'POST', signal: AbortSignal.timeout(4000) });
    const { iceServers: more } = (await answer.json()) as { iceServers?: RTCIceServer | RTCIceServer[] };
    return more ? [...ICE, ...(Array.isArray(more) ? more : [more])] : [...ICE];
  } catch {
    // without it most people can still play
    return [...ICE];
  }
}

async function options(): Promise<PeerOptions> {
  const meeting = meetingFrom(location.search, location.hostname);
  return { debug: 0, config: { iceServers: await iceServers() }, ...(meeting ?? {}) };
}

function open(id: string | null, o: PeerOptions): Promise<Peer> {
  return new Promise((done, fail) => {
    const peer = id ? new Peer(id, o) : new Peer(o);
    const no = (why: Trouble) => {
      clearTimeout(timer);
      peer.destroy();
      fail(new NoWay(why));
    };
    const timer = setTimeout(() => no('offline'), OPENS);
    peer.once('open', () => {
      clearTimeout(timer);
      peer.off('error', early);
      done(peer);
    });
    const early = (e: { type: string }) => no(e.type === 'unavailable-id' ? 'taken' : 'offline');
    peer.once('error', early);
  });
}

/** One connection with two channels: PeerJS's own never loses anything, and a second one beside it may. */
function lineOf(conn: DataConnection): Line {
  const pc = conn.peerConnection;
  const quick = pc.createDataChannel('fast', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
  quick.binaryType = 'arraybuffer';
  let over = false;
  const line: Line = {
    fast: (b) => {
      if (quick.readyState === 'open' && quick.bufferedAmount < FULL) quick.send(b as Uint8Array<ArrayBuffer>);
    },
    sure: (t) => {
      if (conn.open) void conn.send(t);
    },
    onFast: () => undefined,
    onSure: () => undefined,
    onGone: () => undefined,
    get open() {
      return !over && conn.open;
    },
    close: () => {
      // what was said last still has to get out
      setTimeout(() => conn.close(), 120);
      over = true;
    },
  };
  const gone = () => {
    if (over) return;
    over = true;
    line.onGone();
  };
  quick.onmessage = (e: MessageEvent) => e.data instanceof ArrayBuffer && line.onFast(new Uint8Array(e.data));
  conn.on('data', (d) => typeof d === 'string' && line.onSure(d));
  conn.on('close', gone);
  conn.on('error', gone);
  pc.addEventListener('connectionstatechange', () => pc.connectionState === 'failed' && gone());
  return outside(line);
}
/** With `?net` the weather is bad on purpose. */
function outside(line: Line): Line {
  const weather = weatherFrom(location.search);
  return weather ? inWeather(line, weather) : line;
}

export interface Door {
  close: () => void;
  /** False while the meeting server cannot be reached: who is in stays in, but nobody new can come. */
  readonly open: boolean;
}

/** Opens the room. Throws `taken` when somebody else has this door. */
export async function openDoor(code: string, door: number, arrives: (line: Line) => void): Promise<Door> {
  const peer = await open(peerId(code, door), await options());
  if (import.meta.env.DEV) void import('./bridge').then((b) => b.bridgeDoor(code, (line) => arrives(outside(line))));
  let over = false;
  peer.on('connection', (conn) => conn.on('open', () => arrives(lineOf(conn))));
  peer.on('error', () => undefined);
  const again = () => {
    if (over || peer.destroyed) return;
    if (peer.disconnected) peer.reconnect();
    setTimeout(() => !over && peer.disconnected && again(), 4000);
  };
  peer.on('disconnected', () => setTimeout(again, 1000));
  return {
    close: () => {
      over = true;
      setTimeout(() => peer.destroy(), 250);
    },
    get open() {
      return peer.open;
    },
  };
}

/** Rings at one door after the other. */
export async function ring(code: string, doors: readonly number[] = DOORS): Promise<{ line: Line; door: number; hangUp: () => void }> {
  if (import.meta.env.DEV) {
    const { bridged, bridgeRing } = await import('./bridge');
    // the host needs the bridge as well, but he has a real door too: only who is told to rings here
    if (bridged() && new URLSearchParams(location.search).has('only'))
      return { line: outside(await bridgeRing(code)), door: 0, hangUp: () => undefined };
  }
  const peer = await open(null, await options());
  let why: Trouble = 'nobody';
  for (const door of doors) {
    try {
      const line = await call(peer, peerId(code, door));
      return { line, door, hangUp: () => peer.destroy() };
    } catch (e) {
      // somebody was there, but the two networks did not find a way
      if (e instanceof NoWay && e.why !== 'nobody') {
        why = e.why;
        break;
      }
    }
  }
  peer.destroy();
  throw new NoWay(why);
}

function call(peer: Peer, id: string): Promise<Line> {
  return new Promise((done, fail) => {
    const conn = peer.connect(id, { reliable: true, serialization: 'raw' });
    const end = () => {
      clearTimeout(timer);
      peer.off('error', onError);
    };
    const no = (why: Trouble) => {
      end();
      conn.close();
      fail(new NoWay(why));
    };
    const onError = (e: { type: string }) => no(e.type === 'peer-unavailable' ? 'nobody' : 'offline');
    const timer = setTimeout(() => no('blocked'), CONNECTS);
    peer.on('error', onError);
    conn.on('open', () => {
      end();
      done(lineOf(conn));
    });
  });
}
