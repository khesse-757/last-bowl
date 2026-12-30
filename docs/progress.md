# Progress

**Now:** Gate 2.6, the journey, on `gate-2.6/journey`. The brief is `prompts/gate-2.6.md`.

## Roadmap

| Gate              | What it adds                                                                                                        | Status      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1 The look        | One street, the crew, gas and fog                                                                                   | Approved    |
| 2 The feel        | Moving, hitting, shooting, Meet the Crew                                                                            | Approved    |
| 2.5 The full crew | SPIDER and INK, unique movement, signature moves, links, crowds                                                     | Approved    |
| 2.6 The journey   | Refined heroes and the first stage, rough                                                                           | In progress |
| 2.7 Last Call     | The scenes that were fun, with real art, music, sound and story. Also the Stink Report page and recipe card secrets |             |
| 3 Online          | Room codes and four devices                                                                                         |             |
| 4 Spring, then 5  | The four season stages, built with the same rough first method                                                      |             |
| 4.5 Arcade        | Gas Giants and Extra Noodles                                                                                        |             |
| 6 Release         | Finale, Late Night, polish                                                                                          |             |

The briefs replace anything older that disagrees. Design files are updated to match when each gate starts.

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

1. Start Gate 2.6 on its own branch, and update the design files to match it first
2. In Gate 2.6, bring the pairs closer together: JARL with COACH clears the boss first try 79 percent, SPIDER with INK 19
3. Still open: should the gas boost get a bigger cloud and more damage, now that the free move does the climbing? Ask the owner
4. Try 0.3.0 on real phones and with real gamepads
