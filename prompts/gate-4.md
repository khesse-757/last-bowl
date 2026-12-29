# Gate 4: Spring

One complete stage at release quality. It sets the bar for the rest.

## Build

1. Opening scene, title screen, menus, stage select, saves.
2. Spring from start to finish, per `docs/design/STAGES.md`: riverfront, bridge chase, rooftop, garage, The Valet.
3. All six regular Stinkers plus the exhaust pigeons.
4. All twelve toppings with pick screens for one to four players.
5. The rooftop scene after the boss, using the draft line in STORY.md unless the owner has sent a real one.
6. Water and weather shaders. Real sound: if `ELEVENLABS_API_KEY` is set, make effects, one stage theme and one boss
   theme offline. Check credits first and stay under the budget in `docs/decisions.md`. With no budget there, ask.
   Otherwise write chip style music in code.

## Done when

- The stage plays from title to rooftop scene, solo and with four, with no debug keys
- Bots clear it in 6 to 8 minutes, with a first try boss clear rate of 40 to 60 percent
- First stage download is 8 MB or less, and frame rate meets TECH.md in the slowed profile
- `npm run check` passes, both agents have run once, blockers and majors are fixed, and CI is green

## The owner decides

Difficulty, length, jokes, music, and what to change before three more stages copy this one.

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-4.md is met, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 100 turns.
```
