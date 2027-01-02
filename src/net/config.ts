/**
 * The one public address of our own relay, for two networks that cannot reach each other directly. Empty means there is none, and everything else still works.
 * It is not a secret: it only hands out passwords that are good for a short time, and only to our own page. See `relay/README.md`.
 */
export const RELAY = '';

/** Ways to find out how a device looks from outside. They never see the game. */
export const ICE: readonly RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];

/** Two different versions never play together. Goes up with every change to what is sent. */
export const WIRE = 2;
declare const __BUILD__: string;
export const VERSION = `${WIRE}.${typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'}`;

export const peerId = (code: string, door: number): string => `lastbowl-v1-${code}${door ? `-${door + 1}` : ''}`;
/** When a host vanishes, his door stays shut for a while. The next host opens the next one. */
export const DOORS = [0, 1, 2] as const;

export interface Meeting {
  host: string;
  port: number;
  path: string;
  secure: boolean;
}
/** `?meet=9000`: a meeting server on the machine the page comes from, for tests. Never any other machine, so a link cannot send anybody elsewhere. */
export function meetingFrom(search: string, hostname: string): Meeting | null {
  const port = Number(new URLSearchParams(search).get('meet'));
  return Number.isInteger(port) && port > 0 && port < 65536 ? { host: hostname, port, path: '/', secure: false } : null;
}
