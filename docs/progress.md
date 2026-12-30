# Progress

**Now:** Gate 2.6, second pass, Part A, on `gate-2.6/journey`. PR 5. The owner played the first rough: good ideas, too easy, too safe. The brief is
`prompts/gate-2.6-refine.md`. Part B waits for his notes on Part A.

## Roadmap

| Gate              | What it adds                                                                                                        | Status       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1 The look        | One street, the crew, gas and fog                                                                                   | Approved     |
| 2 The feel        | Moving, hitting, shooting, Meet the Crew                                                                            | Approved     |
| 2.5 The full crew | SPIDER and INK, unique movement, signature moves, links, crowds                                                     | Approved     |
| 2.6 The journey   | Refined heroes and the first stage, rough                                                                           | To be played |
| 2.7 Last Call     | The scenes that were fun, with real art, music, sound and story. Also the Stink Report page and recipe card secrets |              |
| 3 Online          | Room codes and four devices                                                                                         |              |
| 4 Spring, then 5  | The four season stages, built with the same rough first method                                                      |              |
| 4.5 Arcade        | Gas Giants and Extra Noodles                                                                                        |              |
| 6 Release         | Finale, Late Night, polish                                                                                          |              |

The briefs replace anything older that disagrees. Design files are updated to match when each gate starts.

## What exists

- All four heroes with full moves, a free air move, ledge grab, crouch, emote and shared ramen, two enemies, one mini boss, three toppings, three rooms
- The sim in `src/sim/`: four players, seeded, snapshots, no renderer. Every feel number is in `src/sim/tuning.ts`.
- Separate Smash and Shoot, two keyboard layouts, 16 bit input
- The Special meter, four signatures, links and The Big One: `special.ts`, `signatures.ts` and `links.ts` in `src/sim/`
- Who is playing: four seats, each a person, a robot or empty. Keyboard or touch plus gamepads on one screen
- Last Call: eight rough scenes in `src/sim/scenes/`, one file each, with `kit.ts` for what they share. Flat shapes in `src/render/blocks/`
- Bowls and swirls in `src/sim/bowls.ts`. Late Night is the old street with a game over
- `?scenes` plays any scene with any hero and any mix of robots. A card after each scene asks how fun it was, and one button copies the scores
- `node tools/journey.mjs 1-8 8` has robots play it all, `node tools/shares.mjs` shows who does the damage
- `tests/review.test.ts` holds everything the Gate 2.5 reviewer found
- `?crowd` opens the fullest street there is, `?wide` shows it one step smaller
- Meet the Crew: every move as a looping card. It turns pages with arrows, a swipe or the arrow keys. The Back Room names moves and has a checklist.
- Touch, keyboard and gamepad, a settings panel, sound made in code
- Tap to Start with full screen, a turned picture on upright phones, menus for short screens, and a home screen app
- `?debug` adds a Tune drawer: change any number live, then copy the changes
- `npm run playtest` runs robots through the waves room and prints a table
- `npm run art` rebuilds every sprite and layer. Only Python is needed.
- Screenshots in `docs/art/gate-1/`, `gate-2/`, `gate-2.5/` and `gate-2.6/`

## Not there yet

- No real music, only a short loop for each scene. No code entry screen. No online play.
- One touch passes for SPIDER. They wait for a later gate.

## Next actions

1. The owner plays Last Call on a Mac and a phone and copies the ratings
2. Change, swap or cut the scenes that were dull. Then merge, and bump the version after a yes
3. Gate 2.7: real backgrounds first for scenes 5 to 8, which all borrow the old street
