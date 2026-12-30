# Gate 2.5: The full crew

Four heroes who feel familiar at first touch and unlike each other a minute later. Test for every choice: if you hid the art,
could you still tell who you were playing?

## 1. Finish SPIDER and INK

Same quality as the others: every move, crouch, hurt, dazed, revive, sit, eat and emote, plus full Meet the Crew pages.
Ratings stay as decided.

- **SPIDER:** curling shots that bounce between enemies, sliding tackle into a volley. Support, Spider Run: a red convertible
  crosses the lane, and friends in the way ride along. One-touch ball passes wait for a later gate. Emote: juggles a ball, then fixes his cuffs.
- **INK:** charged energy blasts, spinning kicks that chain. Support, Living Ink: his tattoos lift off and fight beside him.
  Emote: a two step.

## 2. Unique movement, with no gas needed

Air jumps now come in two steps. The **second press in the air is a free move**, different for each hero. The **third press is the gas
boost**, which still costs gas. Landing resets both. Everyone can also grab a ledge and pull himself up, so nobody is ever stuck.

| Hero | Free air move | Feels like |
| --- | --- | --- |
| JARL | Hammer Vault: he strikes downward and the shock throws him up. It hurts whatever is below | Power |
| SPIDER | Wall kick off any wall, and a flick jump off his own ball in open air | Speed and style |
| INK | Air dash in any of eight directions, with a trail of petals | Freedom |
| COACH | He places a glowing card in the air and steps on it. It stays for two seconds and friends can use it | Planning |

**INK's dash:** jump or up triggers it, and left, right or down held at that moment steer it. With no direction it goes
straight up. This works the same on every keyboard layout, where up is also the jump key.

Give each hero his own run rhythm, landing, turn and stop as well. If the free move makes the gas boost feel less special, say so
in the final message and offer a fix.

## 3. The Special meter and signature moves

- A Special meter, separate from gas. It fills from landing hits, taking hits, and most of all from helping friends.
- A bold ring around a new Special button, a clear bar on each player card, and a glow and sound when full. Keys: F, semicolon, right
  shoulder. It works only when full. Support keeps its own button.
- On phones the Special button sits above Smash and Shoot, so the bottom row keeps its four buttons.
- Signatures last 1.5 to 2.5 seconds. They are original: no names, poses or sounds copied from any show or game.

| Hero | Signature | What happens |
| --- | --- | --- |
| JARL | Thunderclap | His hammer rebuilds brick by brick into a giant axe. He calls down lightning, leaps and splits the lane |
| SPIDER | Kickstart | A motorbike roars in. He launches off it into an overhead bicycle kick and volleys a blazing ball through everyone |
| INK | Full Send | A low sprint with his plain arm swept back and his tattooed arm leading and glowing, a pose of his own. He plants his feet, his tattoos flare, and a huge violet wave clears the lane |
| COACH | Silent But Deadly | He adjusts his glasses. Cards circle him into a glowing seal. He taps the ground once, sound drops out for half a second, then the lane lights up green and gold |

**Links:** a signature started within two seconds of a friend's joins it, blends the colors and hits harder. All players together make
The Big One, which replaces holding Support.

Robot friends count as players: they join links and can complete The Big One. With no friends at all there is no Big One,
only your own signature.

## 4. Four on one screen

- A `?crowd` room with all four heroes, 12 enemies and a boss. Compare today's camera with one whole number step wider for three or
  four players, with screenshots of both.
- Stagger heroes a few pixels in depth. Keep your own hero brightest, fade friends' shots and gas, one full screen effect at a time.
- Limit how many enemies attack at once by player count. Bring them from both sides. Waves 1 to 4 get harder for four players.
- Two gamepads, or a keyboard and a gamepad, can play together on one screen. Robots can fill any empty seat.
  Playing together on one screen is built here, not in Gate 3.

## Done when

- `npm run check` and the build pass. Tests cover the free air moves, ledge grab, meter, four signatures, links of two, three and
  four, and two local players. The 10,000 step replay still matches.
- `?crowd` holds 60 frames a second at 4x slowdown, or the real number is reported
- Phone size screenshots exist of every signature, every free air move, the new pages and the crowd, and each has been looked at
- No hero is more than 10 points from the average in the playtester's boss clears
- Blockers and majors from the reviewer are fixed, and CI is green on the PR

## Rules

Work on its own branch, decide small reversible things alone and log them, never merge or change
VERSION without a yes, run the playtester after the last balance change, run the reviewer once at the end, and finish with one
`DECISION NEEDED` message that has the PR link, steps for Mac and phone, a five minute test plan, what feels weakest, and
questions with recommended answers.
