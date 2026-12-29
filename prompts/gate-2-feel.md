# Gate 2: the feel pass

The owner's brief from 2026-12-29, after the first playable. Stay on branch `gate-2/feel` and PR #2. Keep the crouch, wall,
camp, emote and ramen work already there.

First save this brief, record the decisions in `docs/decisions.md`, and update GAMEPLAY.md, CREW.md and TECH.md.

## Build

1. **Split the Hit button.** Smash and Shoot are separate actions, always. The game never picks for me. Smash swings
   anywhere, on the ground, crouched or in the air, with or without an enemy nearby, and I can hold or mash it. The input
   state is already full at 8 bits, so widen it to 16 everywhere, including snapshots and replays.
2. **Keyboard, new default:** left and right arrows move, up arrow jumps and boosts, down arrow crouches, Space also jumps.
   Left hand: A smash, S shoot, D support, E emote, F reserved for the Special coming next gate. Holding Shoot with up aims
   up instead of jumping. **Second layout** in Settings: WASD to move, W jumps, J smash, K shoot, L support, E emote,
   semicolon Special. Show the right keys everywhere for the chosen layout.
3. **Phone:** Jump, Smash and Shoot are the main buttons, and Support, which replaces Big, is the smaller one.
   **Gamepad:** A jump, X smash, Y shoot, B support, right shoulder Special.
4. **Roles**, shown as one to five:

   | Hero | Smash | Shoot | Speed | Tough |
   | --- | --- | --- | --- | --- |
   | JARL | 5 | 1 | 2 | 5 |
   | SPIDER | 3 | 3 | 5 | 2 |
   | INK | 4 | 4 | 3 | 3 |
   | COACH | 1 | 5 | 4 | 2 |

5. **Balance.** Bricks do more damage per second up close than JARL's own hammer and more than COACH's cards. Cut bricks to
   about a third and make them a short range pinch tool that shoves and staggers. The hammer must be the strongest
   sustained close attack in the game. COACH's cards must be the best ranged damage, with a snappier throw, a stronger hit
   effect and a natural 20 that feels like an event. JARL stays clearly the toughest hero. If he is too strong after this,
   tune the wall or the enemies, not his health.
6. **JARL is mighty and unstoppable**, never called slow, heavy or huge in any text. He builds speed as he runs, and small
   hits cannot interrupt a swing.
7. **Clarity:** the wall shows cracks as it takes damage. The camp shows a ring on the floor and small plus signs, so healing
   and slowing are obvious.
8. **Meet the Crew:** a showcase screen from the title and the pause menu. One page per hero with a large animated sprite, the
   role ratings, and every move as a card that loops its animation, with its name, the key or button for the device in use,
   one plain sentence on what it does, and its cost. Include crouch, gas boost, support, wall or whistle, passives, emote and
   the group ramen. SPIDER and INK get a page marked coming soon. A Try it button opens the Back Room as that hero.
9. **Teaching:** in the Back Room, show a move's name each time it is used, plus a short checklist of moves to try. Name the
   gas boost the first time a player does it.
10. **Waves 1 to 4** a little harder.

## Done when

With proof shown in the conversation:

- `npm run check` and build pass
- Tests cover both layouts, separate Smash and Shoot, and the balance in point 5 as numbers
- The 10,000 step replay still matches
- Phone and desktop screenshots of every showcase page and the Back Room, looked at
- The game starts cleanly from a fresh build on the title, all rooms and the showcase
- One playtester run
- One reviewer run covering this and the crouch and emote work, with blockers and majors fixed
- CI is green on PR #2
- `docs/progress.md` and `docs/devlog.md` are updated

Do not merge or change `VERSION`.

## How to finish

One message headed `DECISION NEEDED` with steps to play on the Mac and the phone, a table of damage per second before and
after, what feels weakest, and questions with recommended answers. Decide small reversible things alone and log them.
