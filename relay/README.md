# The relay

**You may not need it.** Friends on the same Wi-Fi, and most people at home, reach each other directly. Two phones on mobile data often
cannot. Then somebody in the middle has to pass the messages on. That is this.

Everything works without it. Nothing here is switched on until you do the steps below. They take about ten minutes.

## What it costs

Cloudflare's page says: 1,000 GB a month are free, after that 0.05 dollars per GB (read on 2026-12-31, check it before you start:
https://developers.cloudflare.com/realtime/turn/faq/). By our measurements one guest gets about 10 to 20 kB a second, so four friends for
three hours are under 1 GB. Cloudflare may still ask for a payment method. If it does and you do not want that, stop there. The game stays as it is.

## Steps

1. **Account.** Open https://dash.cloudflare.com and sign in, or sign up.
2. **Key.** In the menu on the left: **Realtime**, then **TURN Server**, then create a key. Name it `last-bowl`.
   You see two things: a **key ID** and a **secret**. The secret is shown only once. Leave the page open.
   Do not paste either of them into a chat, a file or a commit.
3. **Terminal**, in this folder:

   ```
   cd relay
   npx wrangler@latest login
   npx wrangler@latest deploy
   ```

   `login` opens the browser once, press Allow. `deploy` prints an address like `https://last-bowl-relay.YOURNAME.workers.dev`. Copy it.

4. **Give it the key.** Each command asks for a value. Paste it there and press Enter. It goes straight to Cloudflare.

   ```
   npx wrangler@latest secret put TURN_KEY_ID
   npx wrangler@latest secret put TURN_KEY_API_TOKEN
   ```

   The first is the key ID, the second is the secret.

5. **Try it.** Put your address into this command. It should print `200`:

   ```
   curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Origin: https://lastbowl.kahdev.me" https://last-bowl-relay.YOURNAME.workers.dev
   ```

   `403` means the Origin is missing or wrong, `502` means the key or the secret is wrong: do step 4 again. Without the `-o /dev/null` it
   prints a password that works for six hours, so leave that in.

6. **Tell the game.** The address is not a secret. Put it into `src/net/config.ts`:

   ```ts
   export const RELAY = 'https://last-bowl-relay.YOURNAME.workers.dev';
   ```

   Or tell Claude the address and let it do this step. Then commit, and merge when you like.

7. **Test.** On the live page, with a phone on mobile data: Play Together, Test my connection. It should say
   "You can play with friends anywhere."

## What it does and does not do

- It only answers our own two pages. A program can pretend to be a page, so there is also a limit: 60 passwords an hour for everybody together.
  Over that, people without a direct way have to wait for the next hour. Everybody else notices nothing.
- A password works for six hours and only opens the relay. The key itself never leaves Cloudflare.
- It stores one number, the count of this hour. No addresses, no names. The relay passes on packets that it cannot read.
- On `localhost` it does not answer, on purpose.

## Switching it off

Set `RELAY` back to `''`, or delete the key under Realtime, TURN Server. Then nobody gets a password any more.
