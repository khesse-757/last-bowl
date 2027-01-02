# Progress

**Now:** Gate 3.6, one more try, on `gate-3.6/one-more-try`. The brief is `prompts/gate-3.6.md`.

## Roadmap

| Gate              | What it adds                                                                                                 | Status   |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | -------- |
| 1 The look        | One street, the crew, gas and fog                                                                            | Approved |
| 2 The feel        | Moving, hitting, shooting, Meet the Crew                                                                     | Approved |
| 2.5 The full crew | SPIDER and INK, unique movement, signature moves, links, crowds                                              | Approved |
| 2.6 The journey   | Refined heroes and the first stage: eight scenes from the booth to Blue Moon, and Clear the Air              | Approved |
| 2.7 Blue Moon     | The final boss of the first chapter, why the bowl was stolen, the regulars, the bikers, six more Stink pages | Approved |
| 2.8 The bow       | The recipe, the eyes, the last stand, no cuts, SPIDER's Punt                                                 | Approved |
| 2.9 Music         | Six songs from the owner in the right places, sound settings, the jukebox                                    | Approved |
| 3 Online          | Room codes and four devices                                                                                  | Approved |
| 3.5 Front door    | Vibes, a menu for every screen, the noodle school, an arcade, drills, level times                            | Approved |
| 3.6 One more try  | Three arcade games worth a second go, nothing covers anything, phones sideways, a clearer ending             | Now      |
| 4 Spring, then 5  | The four season stages, built with the same rough first method                                               |          |
| 4.5 Arcade        | Gas Giants and Extra Noodles                                                                                 |          |
| 6 Release         | Finale, Late Night, polish                                                                                   |          |

The briefs replace anything older that disagrees. Design files are updated to match when each gate starts.

## What exists

- All four heroes with full moves, a free air move, ledge grab, crouch, emote and shared ramen, two enemies, one mini boss, three toppings, three rooms
- The sim in `src/sim/`: four players, seeded, snapshots, no renderer. Every feel number is in `src/sim/tuning.ts`.
- Separate Smash and Shoot, two keyboard layouts, 16 bit input
- The Special meter, four signatures, links and The Big One: `special.ts`, `signatures.ts` and `links.ts` in `src/sim/`
- Who is playing: four seats, each a person, a robot or empty. Keyboard or touch plus gamepads on one screen
- Last Call: eight rough scenes in `src/sim/scenes/`, one file each, with `kit.ts` for what they share. Flat shapes in `src/render/blocks/`
- Health and bowls: three hits hurt, no hit takes a healthy hero down, forty fish cakes make a life, no lives is game over (`src/sim/bowls.ts`)
- Blue Moon in `src/sim/scenes/blue/` and `src/render/blue/`: siege, breath, climb, moon run, inside, last fart. Measure it with `node tools/bluemoon.mjs`
- Boss pages in Meet the Stink run the real fights: `src/ui/bossPages.ts`
- Eight enemies and two small bosses, one file each in `src/sim/enemies/`. Things in the air that can be hit back: `missiles.ts`
- Scenes 1 to 3 with drawn sprites: the booth goes wrong, the kitchen with the Dishwasher, and a 66 floor fire escape with the Crop Duster.
  The climb is a list in `src/sim/scenes/escapeMap.ts`. The helpers are `escapeParts.ts` and `doors.ts`
- Late Night: waves with an idea each (`waves.ts`), roofs, doors that rattle, both small bosses
- The Back Room: Call somebody opens a page with every enemy (`src/ui/training.ts`). Keys 1 and up do the same, 0 clears
- `?scenes` plays any scene with any hero and any mix of robots. A card after each scene asks how fun it was, and one button copies the scores
- `node tools/journey.mjs 1-8 8` has robots play it all, `node tools/shares.mjs` shows who does the damage
- `tests/review.test.ts` and `tests/review26.test.ts` hold what the reviewers found
- `?crowd` opens the fullest street there is, `?wide` shows it one step smaller
- Meet the Crew: every move as a looping card. It turns pages with arrows, a swipe or the arrow keys. The Back Room names moves and has a checklist.
- Touch, keyboard and gamepad, a settings panel, sound made in code
- Tap to Start with full screen, a turned picture on upright phones, menus for short screens, and a home screen app
- The menu: `tools/scene/menu.py` (street), `src/game/titleLife.ts` (who does what), `src/render/menuSet.ts` (the Stink behind the roof), `src/ui/start.ts` (the upright poster)
- Music: `src/audio/score.ts` says what plays where (only this file, it reads the world), `player.ts` plays it on the audio clock, `beat.ts` is the maths, `music.ts` mixes and ducks,
  `songs.ts` loads, `loops.ts` is the original music (Settings, Music, Original). Cutscenes are quiet (`isTold`). `?jukebox` plays every song and layer. The songs come from the owner: `src/assets/music/` and `tools/music/beats.py`
- Every scene without a fight has a Skip button, and nothing else skips it: the pictures, dinner and the theft, the poses after a boss, the walk to the next scene, the changes in the finale (`canSkip` in `app.ts`).
  Enter and the View button of a gamepad do the same. The walk and the finale only have it from the second time on
- Level Select on the title: `src/ui/sceneSelect.ts`, the eight scenes and four ways into Blue Moon. Leaving a level goes back to it. `tests/levels.test.ts`
- Gate 2.8: approved by the owner. The recipe story, the eyes, the last stand, no cuts, the Punt, INK's Open Road (`openRoad.ts`), the shop is called Dandelion
- Nothing cuts in Blue Moon: `blue/flights.ts` (sim), `blue/ways.ts` (picture). `node tools/seams.mjs 0123` prints how far anybody moves in one step, `tests/seams.test.ts` holds it
- `?debug` adds a Tune drawer: change any number live, then copy the changes
- `npm run playtest` runs robots through the waves room and prints a table
- `npm run art` rebuilds every sprite and layer. Only Python is needed.
- Screenshots in `docs/art/gate-1/`, `gate-2/`, `gate-2.5/` and `gate-2.6/`

- The opening story (`src/ui/story.ts`), then dinner goes wrong in the shop. Skip goes to the fight
- Every scene ends on purpose (`outro.ts`), three chapters with results (`src/game/tally.ts`, `src/ui/results.ts`), and Sock Storm (`storm.ts`)
- Best waves overall, for each hero alone and for crews of two to four (`src/game/waves.ts`)
- How to Play (`src/ui/howPages.ts`) and Meet the Stink (`src/ui/stinkPages.ts`): little fights that play themselves, in the real game

- The finale: `finale.ts` (steps), `wheel.ts`, `halves.ts`, `fondue.ts`, `moon.ts`, `friends.ts`, `ascent.ts`, `changes.ts` in `src/sim/scenes/`, drawn by `src/render/finaleSet.ts`,
  with the payoff pictures in `src/ui/story.ts`. `tests/finale.test.ts` plays it with every hero

- The rooftops: four bells and the falling sign in `rooftops.ts`, Big Coo in `bigCoo.ts`, drawn by `src/render/roofSet.ts`. `tests/roofs.test.ts`
- A full crew: bigger groups (`doors.ts`, `guards.ts`, `limitOf`), more attackers (`turns.ts`), socks that chase and jump (`sock.ts`), crumbs on fliers (`crumbs.ts`). Only in the journey. `tests/crowd.test.ts`
- Clear the Air, the second bonus room: `fresh.ts`, `src/render/freshSet.ts`, `tools/sprites/fresh.py`, from every results screen. `tests/fresh.test.ts`

- Gate 3, online: Play Together, the lobby in the booth, four devices, two people on one of them, coming back, a new host, Test my connection, and
  a relay that is ready but not switched on (`relay/README.md`). The map of it is "Online play" in `docs/design/TECH.md`

## Not there yet

- The words for the seasons open Level Select, because their stages do not exist yet.

- One touch passes for SPIDER. They wait for a later gate.

## Next actions

1. Gate 3, online, is live. Open: VERSION when the owner approves the release, and the relay if he wants it.

Known and left alone:

- Blue Moon takes robots three to five minutes, people more.
- The second half of the fight inside the moon ("deeper") is the longest part. SPIDER once needed 105 seconds.
- Big Coo was hard for SPIDER when a slow hand played him: at least eight lives and seven minutes in one run. That was before his ball came home faster.
- On Spicy a robot alone loses 1 to 5 lives in Blue Moon, not always the 2 the brief asks for.
- A few files are longer than 200 lines.

## Gate 3.5, where things are

- Vibes: `src/audio/vibes.ts` is the list, `score.ts` says what plays where in each. A new vibe is one more entry and its songs
- Menus: `src/game/front.ts` is the way through them, `src/ui/page.ts` their bones, `src/game/page.ts` sets `low`, `tiny`, `upright` and `big`, `src/menus.css` uses them. `src/ui/steer.ts` moves with keys and a gamepad
- `node tools/steer.mjs` checks the menus with keys and a gamepad: held sticks, Escape, B, Pause, Level Select, and two people online
- `node tools/firstplay.mjs <touch|keys|pad> <hero> <width> <height> [dinner]` plays somebody new from the first tap through all six lessons
- `node tools/menus.mjs <out> [browsers] [sizes] [menus]` taps through every menu at twelve sizes, measures it and takes a picture
- The classroom is one scene: `scenes/school.ts` runs it, `courses.ts` has the hero lessons and the drills, `ui/lessonBoard.ts` has every line. `run.mark` is where a course began
- The arcade: `src/game/machines.ts` is the list. A new machine is one entry, with its picture in `src/ui/arcadeScreens.ts`. Scores in `scores.ts`, drill times in `drills.ts`
- Rooftop Rush is `scenes/rush.ts`, Clear the Air is `scenes/fresh.ts` with its own robot in `src/bot/air.ts`, Sock Storm is `scenes/storm.ts`
- Times: `src/game/clock.ts` counts steps for each level, keeps the run of the story with the save, and the best by crew size
