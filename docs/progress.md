# Progress

**Now:** Gate 2, the feel, is built and in review on `gate-2/feel`. It waits for the owner to play it.

| Gate                            | State    |
| ------------------------------- | -------- |
| 1. The look                     | Approved |
| 2. The feel                     | Review   |
| 3. The crew online              |          |
| 4. Spring                       |          |
| 5. Summer, fall, winter, finale |          |
| 6. Late Night and release       |          |

## What exists

- JARL and COACH with full moves, a crouch, an emote each and shared ramen, two enemies, one mini boss, three toppings, three rooms
- The sim in `src/sim/`: four players, seeded, snapshots, no renderer. Every feel number is in `src/sim/tuning.ts`.
- Separate Smash and Shoot, two keyboard layouts, 16 bit input with room for the Special
- Meet the Crew: every move as a looping card. The Back Room names moves and has a checklist.
- Touch, keyboard and gamepad, a settings panel, sound made in code
- `?debug` adds a Tune drawer: change any number live, then copy the changes
- `npm run playtest` runs robots through the waves room and prints a table
- `npm run art` rebuilds every sprite and layer. Only Python is needed.
- Screenshots in `docs/art/gate-1/` and `docs/art/gate-2/`

## Not there yet

- No music. No code entry screen. No online play. SPIDER and INK only stand on the title.
- Extra gamepads do not join as extra players. A robot can fill the second seat.

## Next actions

1. The owner plays Gate 2 and sends feel notes or approves the merge
2. After a yes: merge, bump `VERSION`, check the live site
3. Then `prompts/gate-3.md`, plus a crouch and emotes for SPIDER and INK. The rules and the ramen table already work for
   all four, only `crouch`, `crouched`, `rise`, `crouchhit`, `crouchshoot`, `sit`, `emote` and `eat` drawings are missing.
