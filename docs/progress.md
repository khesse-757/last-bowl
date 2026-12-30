# Progress

**Now:** Gate 2, the feel, is approved and released as 0.2.0. 0.2.1 fixes how it starts and fits on phones. Next is `prompts/gate-2.5.md`.

## Roadmap

| Gate                  | What it adds                                                                  | Status    |
| --------------------- | ----------------------------------------------------------------------------- | --------- |
| 1 The look            | One street, the crew, gas and fog                                             | Approved  |
| 2 The feel            | Moving, hitting, shooting, Meet the Crew                                      | Approved  |
| 2.5 The full crew     | SPIDER and INK, unique movement, signature moves, links, crowds               | Next      |
| 2.6 A reason to fight | Enemies that suit each hero, items, lives, secrets, the story page, the climb | After 2.5 |
| 3 Online              | Room codes and four devices. Nothing else                                     |           |
| 4 Spring              | The first complete stage                                                      |           |
| 4.5 Arcade            | Two bonus games                                                               |           |
| 5 and 6               | The other stages, the finale, Late Night, release                             |           |

The briefs for 2.5, 2.6 and 4.5 replace anything older that disagrees. Design files are updated to match when each gate starts.

## What exists

- JARL and COACH with full moves, a crouch, an emote each and shared ramen, two enemies, one mini boss, three toppings, three rooms
- The sim in `src/sim/`: four players, seeded, snapshots, no renderer. Every feel number is in `src/sim/tuning.ts`.
- Separate Smash and Shoot, two keyboard layouts, 16 bit input with room for the Special
- Meet the Crew: every move as a looping card. It turns pages with arrows, a swipe or the arrow keys. The Back Room names moves and has a checklist.
- Touch, keyboard and gamepad, a settings panel, sound made in code
- Tap to Start with full screen, a turned picture on upright phones, menus for short screens, and a home screen app
- `?debug` adds a Tune drawer: change any number live, then copy the changes
- `npm run playtest` runs robots through the waves room and prints a table
- `npm run art` rebuilds every sprite and layer. Only Python is needed.
- Screenshots in `docs/art/gate-1/` and `docs/art/gate-2/`

## Not there yet

- No music. No code entry screen. No online play. SPIDER and INK only stand on the title.
- Extra gamepads do not join as extra players. A robot can fill the second seat.

## Next actions

1. The owner tries 0.2.1 on real phones
2. Start Gate 2.5 on its own branch, and update the design files to match it first
