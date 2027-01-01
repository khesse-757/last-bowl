import { ICE, RELAY } from './config';
import { iceServers, meets } from './peer';

/** What this network can do. Found out here, shown here, sent to nobody. */
export interface Found {
  /** The meeting place answers. Without it nobody finds anybody. */
  meets: boolean;
  /** Two ends in this page could talk to each other at all. */
  talks: boolean;
  /** How this device looks from outside, as the browser describes it, one line per way. */
  ways: readonly string[];
  /** Our own relay works from here. Null when there is none. */
  relay: boolean | null;
}
export type Verdict = 'offline' | 'nothing' | 'wifi' | 'anywhere' | 'relay';

/** Kind, protocol, address and port of a candidate line. */
function read(line: string): { kind: string; udp: boolean; ip: string; port: string } {
  const p = line.split(' ');
  return { udp: p[2]?.toLowerCase() === 'udp', ip: p[4] ?? '', port: p[5] ?? '', kind: p[7] ?? '' };
}

/**
 * Two servers outside were asked how this device looks. The same answer twice: friends can find it. Two different answers: the network changes
 * its door for everybody it talks to, like most mobile networks do, and a friend knocks at the wrong one.
 */
export function judge(f: Found): Verdict {
  if (!f.meets) return 'offline';
  if (!f.talks) return 'nothing';
  if (f.relay) return 'anywhere';
  const ways = f.ways.map(read).filter((w) => w.udp);
  const seen = new Set(ways.filter((w) => w.kind === 'srflx' && !w.ip.includes(':')).map((w) => w.ip + w.port));
  const own = new Set(ways.filter((w) => w.kind === 'host' && !w.ip.includes(':')).map((w) => w.ip + w.port));
  if (!seen.size) return 'relay';
  return seen.size > Math.max(1, own.size) ? 'relay' : 'anywhere';
}

function gather(servers: RTCIceServer[], relayOnly: boolean, ms: number): Promise<string[]> {
  return new Promise((done) => {
    const pc = new RTCPeerConnection({ iceServers: servers, iceTransportPolicy: relayOnly ? 'relay' : 'all' });
    const ways: string[] = [];
    const end = () => {
      clearTimeout(timer);
      pc.close();
      done(ways);
    };
    const timer = setTimeout(end, ms);
    pc.onicecandidate = (e) => {
      if (!e.candidate) return end();
      if (e.candidate.candidate) ways.push(e.candidate.candidate);
      if (relayOnly) end();
    };
    pc.createDataChannel('x');
    void pc
      .createOffer()
      .then((o) => pc.setLocalDescription(o))
      .catch(end);
  });
}

/** Two ends in this page. */
async function talks(): Promise<boolean> {
  const [a, b] = [new RTCPeerConnection(), new RTCPeerConnection()];
  try {
    a.onicecandidate = (e) => void b.addIceCandidate(e.candidate ?? undefined).catch(() => undefined);
    b.onicecandidate = (e) => void a.addIceCandidate(e.candidate ?? undefined).catch(() => undefined);
    const channel = a.createDataChannel('x');
    const open = new Promise<boolean>((done) => {
      channel.onopen = () => done(true);
      setTimeout(() => done(false), 5000);
    });
    const offer = await a.createOffer();
    // the other end has to know the first one before its ways arrive
    await b.setRemoteDescription(offer);
    await a.setLocalDescription(offer);
    const reply = await b.createAnswer();
    await a.setRemoteDescription(reply);
    await b.setLocalDescription(reply);
    return await open;
  } catch {
    return false;
  } finally {
    a.close();
    b.close();
  }
}

export async function checkup(): Promise<Verdict> {
  if (typeof RTCPeerConnection === 'undefined') return judge({ meets: await meets(), talks: false, ways: [], relay: null });
  const [met, talk, ways, relay] = await Promise.all([
    meets(),
    talks(),
    gather([...ICE], false, 5000),
    RELAY ? iceServers().then((s) => gather(s, true, 6000).then((w) => w.length > 0)) : null,
  ]);
  return judge({ meets: met, talks: talk, ways, relay });
}
