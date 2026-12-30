# Progress

**Now:** Gate 2.5, the full crew, is built on `gate-2.5/crew` and waits for the owner to play it. The live site is still 0.2.1.

## Roadmap

| Gate                  | What it adds                                                                  | Status    |
| --------------------- | ----------------------------------------------------------------------------- | --------- |
| 1 The look            | One street, the crew, gas and fog                                             | Approved  |
| 2 The feel            | Moving, hitting, shooting, Meet the Crew                                      | Approved  |
| 2.5 The full crew     | SPIDER and INK, unique movement, signature moves, links, crowds               | To play   |
| 2.6 A reason to fight | Enemies that suit each hero, items, lives, secrets, the story page, the climb | After 2.5 |
| 3 Online              | Room codes and four devices. Nothing else                                     |           |
| 4 Spring              | The first complete stage                                                      |           |
| 4.5 Arcade            | Two bonus games                                                               |           |
| 5 and 6               | The other stages, the finale, Late Night, release                             |           |

The briefs for 2.5, 2.6 and 4.5 replace anything older that disagrees. Design files are updated to match when each gate starts.

## What exists

- All four heroes with full moves, a free air move, ledge grab, crouch, emote and shared ramen, two enemies, one mini boss, three toppings, three rooms
- The sim in `src/sim/`: four players, seeded, snapshots, no renderer. Every feel number is in `src/sim/tuning.ts`.
- Separate Smash and Shoot, two keyboard layouts, 16 bit input
- The Special meter, four signatures, links and The Big One: `special.ts`, `signatures.ts` and `links.ts` in `src/sim/`
- Who is playing: four seats, each a person, a robot or empty. Keyboard or touch plus gamepads on one screen
- `tests/review.test.ts` holds everything the Gate 2.5 reviewer found
- `?crowd` opens the fullest street there is, `?wide` shows it one step smaller
- Meet the Crew: every move as a looping card. It turns pages with arrows, a swipe or the arrow keys. The Back Room names moves and has a checklist.
- Touch, keyboard and gamepad, a settings panel, sound made in code
- Tap to Start with full screen, a turned picture on upright phones, menus for short screens, and a home screen app
- `?debug` adds a Tune drawer: change any number live, then copy the changes
- `npm run playtest` runs robots through the waves room and prints a table
- `npm run art` rebuilds every sprite and layer. Only Python is needed.
- Screenshots in `docs/art/gate-1/`, `gate-2/` and `gate-2.5/`

## Not there yet

- No music. No code entry screen. No online play.
- One touch passes for SPIDER. They wait for a later gate.

## Next actions

1. The owner plays Gate 2.5 and answers the `DECISION NEEDED` message
2. After a yes: merge, bump `VERSION`, start `prompts/gate-2.6.md`
