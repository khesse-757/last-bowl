import { describe, expect, it } from 'vitest';
import { judge } from '../../src/net/checkup';
import { atEdge } from '../../src/ui/farFriends';

const host = (n: number) => `candidate:1 1 udp 2113937151 abc-${n}.local 5000${n} typ host generation 0`;
const seen = (port: number, ip = '203.0.113.9') => `candidate:2 1 udp 1677729535 ${ip} ${port} typ srflx raddr 0.0.0.0 rport 0`;
const good = { meets: true, talks: true, relay: null };

describe('test my connection', () => {
  it('the same door for everybody: friends anywhere', () => {
    expect(judge({ ...good, ways: [host(1), seen(4000)] })).toBe('anywhere');
    // two cards in one computer
    expect(judge({ ...good, ways: [host(1), host(2), seen(4000), seen(4001)] })).toBe('anywhere');
  });
  it('another door for everybody, or none at all: the relay', () => {
    expect(judge({ ...good, ways: [host(1), seen(4000), seen(4711)] })).toBe('relay');
    expect(judge({ ...good, ways: [host(1)] })).toBe('relay');
  });
  it('a relay that works makes everything work', () => {
    expect(judge({ ...good, ways: [host(1)], relay: true })).toBe('anywhere');
  });
  it('no meeting place, or no way to talk at all', () => {
    expect(judge({ ...good, meets: false, ways: [] })).toBe('offline');
    expect(judge({ ...good, talks: false, ways: [] })).toBe('nothing');
  });
});

describe('a friend outside of my picture', () => {
  it('looks in from his side, and is not there while I can see him', () => {
    expect(atEdge(200, 200, 480, 270, 60)).toBeNull();
    expect(atEdge(-300, 200, 480, 270, 60)).toMatchObject({ dx: -1, dy: 0, x: 13 });
    expect(atEdge(900, 200, 480, 270, 60)).toMatchObject({ dx: 1 });
    expect(atEdge(240, -400, 480, 270, 60)).toMatchObject({ dx: 0, dy: -1, y: 60 });
  });
});
