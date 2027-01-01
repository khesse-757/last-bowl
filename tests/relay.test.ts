import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain JavaScript, it runs at Cloudflare
import worker, { Counter, PER_HOUR } from '../relay/worker.js';

const PAGE = 'https://lastbowl.kahdev.me';
function env() {
  const kept = new Map<string, unknown>();
  const counter = new Counter({
    storage: { get: async (k: string) => kept.get(k), put: async (k: string, v: unknown) => void kept.set(k, v) },
  });
  return { kept, TURN_KEY_ID: 'id', TURN_KEY_API_TOKEN: 'secret', COUNTER: { idFromName: () => 1, get: () => counter } };
}
const ask = (e: object, origin?: string, method = 'POST'): Promise<Response> =>
  worker.fetch(new Request('https://relay/', { method, headers: origin ? { Origin: origin } : {} }), e);
const cloudflare = (ok = true) => {
  const call = vi.fn(
    async (_url: string, _how: RequestInit) =>
      new Response(JSON.stringify(ok ? { iceServers: [{ urls: ['turn:x'] }] } : { error: 'secret stuff' }), { status: ok ? 201 : 401 }),
  );
  vi.stubGlobal('fetch', call);
  return call;
};
afterEach(() => void vi.unstubAllGlobals());

describe('the relay', () => {
  it('gives our page a password that does not last, and never the key', async () => {
    const call = cloudflare();
    const r = await ask(env(), PAGE);
    const text = await r.text();
    expect([r.status, r.headers.get('Access-Control-Allow-Origin')]).toEqual([200, PAGE]);
    expect(JSON.parse(text)).toEqual({ iceServers: [{ urls: ['turn:x'] }] });
    expect(text).not.toContain('secret');
    expect(JSON.parse(call.mock.calls[0]![1].body as string).ttl).toBeLessThanOrEqual(6 * 3600);
  });
  it('gives nobody else anything, and does not even ask', async () => {
    const call = cloudflare();
    for (const o of [undefined, 'https://evil.example', 'https://lastbowl.kahdev.me.evil.example', 'null'])
      expect((await ask(env(), o)).status).toBe(403);
    expect((await ask(env(), PAGE, 'GET')).status).toBe(405);
    expect(call).not.toHaveBeenCalled();
  });
  it('stops after enough in one hour, and keeps nothing but a number', async () => {
    cloudflare();
    const e = env();
    for (let n = 0; n < PER_HOUR; n++) expect((await ask(e, PAGE)).status).toBe(200);
    expect((await ask(e, PAGE)).status).toBe(429);
    expect(Object.keys(e.kept.get('count') as object)).toEqual(['hour', 'n']);
  });
  it('says nothing about what went wrong at Cloudflare', async () => {
    cloudflare(false);
    const r = await ask(env(), PAGE);
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('stuff');
  });
});
