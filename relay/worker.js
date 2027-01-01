/**
 * Hands out short lived passwords for Cloudflare's relay, so two phones on mobile data can play together.
 * The key lives only at Cloudflare, as two secrets. Nothing is stored about anybody: one number, how many passwords went out this hour.
 */
const PAGES = ['https://lastbowl.kahdev.me', 'https://khesse-757.github.io'];
/** Passwords in one hour, for everybody together. Four friends need four, and a few more when somebody reconnects. */
export const PER_HOUR = 60;
/** How long a password works, in seconds: one long evening. */
const LASTS = 6 * 3600;

const answer = (status, body, origin) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}) }, // prettier-ignore
  });

/** Counts, and only that. There is one of it, so nobody can go around the limit by asking somewhere else. */
export class Counter {
  constructor(state) {
    this.storage = state.storage;
  }
  async fetch() {
    const hour = Math.floor(Date.now() / 3600000);
    const was = (await this.storage.get('count')) ?? { hour, n: 0 };
    const n = was.hour === hour ? was.n + 1 : 1;
    if (n > PER_HOUR) return new Response('full', { status: 429 });
    await this.storage.put('count', { hour, n });
    return new Response('ok');
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!PAGES.includes(origin)) return answer(403, { error: 'not for this page' });
    if (request.method !== 'POST') return answer(405, { error: 'POST only' }, origin);
    const counted = await env.COUNTER.get(env.COUNTER.idFromName('all')).fetch('https://counter/');
    if (!counted.ok) return answer(429, { error: 'enough for this hour' }, origin);
    const from = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: LASTS }),
    });
    // what went wrong there is nobody's business out here
    if (!from.ok) return answer(502, { error: 'no password right now' }, origin);
    const { iceServers } = await from.json();
    return answer(200, { iceServers }, origin);
  },
};
