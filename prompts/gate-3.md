# Gate 3: The crew online

Four friends, four devices, one room.

## Build

1. SPIDER and INK, all moves and final art.
2. Rooms by code, link and QR. Lobby with hero select. The code box from `src/game/codes.ts` with every secret word.
3. Host run sim, inputs, snapshots, prediction, interpolation, rejoin, version check, clear error messages.
4. Same couch play with gamepads.
5. Revives, four player The Big One, Spider Run with friends aboard, one-touch ball passes.
6. A `?net` overlay with delay, loss, correction size and packet size, and switches to fake a bad network.

## Done when

- `npm run check` passes, including four simulated clients agreeing with the host after 5 minutes at 150 ms delay,
  40 ms jitter and 5 percent loss
- A Playwright test connects four browser pages through a real room code and plays 60 seconds
- Snapshots stay under 1.5 KB and corrections above 48 pixels happen less than once a minute
- The reviewer and playtester agents have each run once, and blockers and majors are fixed
- CI is green on the gate's PR

## The owner decides

One real session with the whole crew on their own phones and laptops. Also whether a relay server is needed.

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-3.md is met, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 100 turns.
```
