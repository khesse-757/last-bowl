# Gate 5: Summer, fall, winter and the finale

Three more stages and the ending, one at a time: summer, then fall, then winter, then the finale.
Run this prompt once per part and set the goal for that part only.

## Build, per part

1. The route, the middle set piece and the boss, per `docs/design/STAGES.md`.
2. The local enemy, stage theme, boss theme and the honest scene after it.
3. For the finale: the Stink, the soccer bag, the last bowl, credits.
4. Reuse before inventing. New systems only where a boss needs one.

## Done when, per part

- It plays start to finish, solo and with four, and unlocks the next part and its secret word
- Bots clear it in 6 to 8 minutes (finale: 2 to 3), with a first try boss clear rate of 40 to 60 percent
- Every boss phase is readable at phone size, checked in screenshots of each wind up
- `npm run check` passes, both agents have run once, blockers and majors are fixed, and CI is green

## The owner decides

After each part: is this boss right for its hero?

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-5.md is met for the part named in my last message, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 120 turns.
```
