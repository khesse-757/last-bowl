# Gate 2: The feel

Make moving, hitting and farting fun in a plain room.

## Build

1. The sim: fixed steps, seeded RNG, input states for four players, snapshots, collisions, hitboxes, events.
2. JARL and COACH fully playable with final art and all moves. SPIDER and INK can wait.
3. Two enemies: Gym Sock and Too Much Cologne. One mini boss: a big Old Cheese.
4. Touch, keyboard and gamepad. Touch buttons sized and placed for thumbs, with a settings panel.
5. Hit feel, placeholder sounds made in code, HUD, gas meter, three toppings.
6. Three test rooms: flat, platforms, and one with waves that get harder.
7. A bot that can play the rooms, and tests for the sim rules.

## Done when

- `npm run check` passes with sim tests for damage, gas, revive, toppings and replay from a seed
- The same seed and inputs give the same snapshot after 10,000 steps
- The playtester agent has reported once, with nobody stuck
- The reviewer agent has run once and its blockers and majors are fixed
- CI is green on the gate's PR and the build works by touch at 844 by 390

## The owner decides

Is it fun with no story and three plain rooms? Speed, jump height, weight of the hits, button layout.

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-2.md is met, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 80 turns.
```
