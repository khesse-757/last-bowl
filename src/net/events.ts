import { EVENTS, type EventType, type SimEvent } from '../sim/events';
import { BadMessage, type Reader, type Writer } from './bytes';

export interface TickEvent extends SimEvent {
  tick: number;
}
const NUMBER = new Map<EventType, number>(EVENTS.map((t, i) => [t, i]));
/** Only the host's own list needs these. */
const HOME: readonly EventType[] = ['dealt'];
export const travels = (e: SimEvent): boolean => !HOME.includes(e.type);

const whole = (v: number): boolean => Number.isInteger(v) && Math.abs(v) < 2 ** 30;
const clean = (v: number): number => (Number.isFinite(v) ? v : 0);

export function writeEvent(out: Writer, e: TickEvent, after: number): void {
  const [n, dir] = [clean(e.n), clean(e.dir)];
  out.num(e.tick - after);
  out.u8(NUMBER.get(e.type) as number);
  out.int(Math.round(clean(e.x)));
  out.int(Math.round(clean(e.y)));
  out.u8((e.who + 1) | (whole(n) ? 0 : 8) | (whole(dir) ? 0 : 16));
  if (whole(n)) out.int(n);
  else out.f32(n);
  if (whole(dir)) out.int(dir);
  else out.f32(dir);
}

export function readEvent(from: Reader, after: number): TickEvent {
  const tick = after + from.num();
  const type = EVENTS[from.u8()];
  if (!type) throw new BadMessage('no such event');
  const [x, y, bits] = [from.int(), from.int(), from.u8()];
  const who = (bits & 7) - 1;
  if (who > 3) throw new BadMessage('no such seat');
  const n = bits & 8 ? from.f32() : from.int();
  return { tick, type, x, y, who, n, dir: bits & 16 ? from.f32() : from.int() };
}
