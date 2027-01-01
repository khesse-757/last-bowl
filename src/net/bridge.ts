import type { Line } from './line';

/**
 * For tests only, and not in the built site: a line over a WebSocket on this machine (`?bridge=9100`), for browsers that cannot make a real
 * connection while a tool drives them. Everything above the line stays the same. The other end is `tools/crowd.mjs`.
 */
const port = (): number => Number(new URLSearchParams(location.search).get('bridge')) || 0;
export const bridged = (): boolean => port() > 0;

function lineOn(send: (data: string | Uint8Array<ArrayBuffer>) => void, close: () => void): Line {
  const line = { onFast: () => undefined, onSure: () => undefined, onGone: () => undefined, open: true } as unknown as Line & {
    open: boolean;
  };
  line.fast = (b) => line.open && send(b as Uint8Array<ArrayBuffer>);
  line.sure = (t) => line.open && send(t);
  line.close = () => {
    line.open = false;
    setTimeout(close, 120);
  };
  return line;
}

/** The host: one socket, and whoever comes has a number in front of everything. */
export function bridgeDoor(code: string, arrives: (line: Line) => void): void {
  if (!port()) return;
  const ws = new WebSocket(`ws://${location.hostname}:${port()}/host/${code}`);
  ws.binaryType = 'arraybuffer';
  const lines = new Map<number, Line>();
  const lineFor = (n: number): Line => {
    const line = lineOn(
      (d) => {
        if (typeof d === 'string') return ws.send(String.fromCharCode(65 + n) + d);
        const out = new Uint8Array(d.length + 1);
        out[0] = n;
        out.set(d, 1);
        ws.send(out);
      },
      () => undefined,
    );
    lines.set(n, line);
    arrives(line);
    return line;
  };
  ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
    if (typeof data === 'string') {
      const n = data.charCodeAt(0) - 65;
      const rest = data.slice(1);
      if (rest === 'gone') lines.get(n)?.onGone();
      else (lines.get(n) ?? lineFor(n)).onSure(rest);
    } else {
      const bytes = new Uint8Array(data);
      lines.get(bytes[0]!)?.onFast(bytes.subarray(1));
    }
  };
}

/** A guest. */
export function bridgeRing(code: string): Promise<Line> {
  return new Promise((done, fail) => {
    const ws = new WebSocket(`ws://${location.hostname}:${port()}/join/${code}`);
    ws.binaryType = 'arraybuffer';
    const line = lineOn(
      (d) => ws.send(d),
      () => ws.close(),
    ) as Line & { open: boolean };
    ws.onopen = () => done(line);
    ws.onerror = () => fail(new Error('no bridge'));
    ws.onclose = () => {
      if (line.open) {
        line.open = false;
        line.onGone();
      }
    };
    ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) =>
      typeof data === 'string' ? line.onSure(data) : line.onFast(new Uint8Array(data));
  });
}
