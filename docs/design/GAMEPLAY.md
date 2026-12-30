# Gameplay

A journey to the right, and up, and down, made of short scenes that each do one new thing. A side view: run, blast stinky
things, brawl whatever gets close, spend gas at the right moment. A stage is about eight scenes and takes five to eight minutes,
boss included. The old street of waves is only Late Night now.

## Rules for every scene

1. One new idea each, 30 to 75 seconds long. You can say it in five words.
2. The place changes every scene: shape, height, speed or rules. At least half the scenes use height for real.
3. Enemies come from somewhere: a door, a manhole, a window, a truck. Never just the edge of the screen, and never from both sides
   at once unless that is the idea.
4. At most 6 enemies in view alone and 8 with four players. Small ones fall in one or two hits. Bigger ones are a small puzzle.
5. More players means more to do, not more bodies: second paths, jobs, targets in different parts of the screen.
6. You can always see yourself. No hit effect is bigger than the hero, and one big effect at a time.
7. A laugh or a story beat in every scene, in a few words or none.
8. Robots help and never hog. They leave finishing hits, levers and pickups to people.

## Controls

| Action | Phone, landscape | Keyboard, default | Keyboard, second layout | Gamepad |
| --- | --- | --- | --- | --- |
| Move | Floating left stick | Left and right arrows | A and D | Left stick |
| Jump, then a free move, then a gas boost | Jump | Up arrow or Space | W or Space | A |
| Crouch | Stick down | Down arrow | S | Stick down |
| Smash | Smash | A | J | X |
| Shoot | Shoot | S | K | Y |
| Support | Support, the smaller button | D | L | B |
| Emote | Tap your own portrait | E | E | D-pad down |
| Special, only when its meter is full | Special, above Smash and Shoot | F | Semicolon | Right shoulder |

**Smash and Shoot are separate, always.** The game never picks for you. Smash swings on the ground, crouched and in the
air, with or without anybody near, held or mashed. Shoot always shoots.

Holding Shoot and pressing up aims up instead of jumping. A jump that already began stays a jump and
shoots forward.
Down crouches on the ground. On a platform a tap of down only ducks, and holding it a moment drops you through. Down plus
jump drops at once. An upright phone draws the whole game sideways.
Every screen names the buttons of the device and layout in use.
Settings: keyboard layout, button size, left handed layout, screen shake, flash reduction, music and effects volume, fart volume.

## In the air

Three presses, three steps. Landing gives them all back.

1. **Jump.** Hold it to go higher.
2. **The free move.** Different for every hero, and it never costs gas.
3. **The gas boost.** One per jump, 20 gas, with the cloud and the damage it always had.

| Hero | Free air move | What it does |
| --- | --- | --- |
| JARL | Hammer Vault | He strikes down and the shock throws him up. It hurts whatever is below |
| SPIDER | Wall Kick, Flick Jump | Next to any wall he kicks off it, up to three times. In open air he jumps off his own ball, once |
| INK | Petal Dash | A straight dash in one of eight directions, with a trail of petals. Nothing touches him during it |
| COACH | Card Flight | Hold jump and his cards swirl into a disc under his feet. He steers in eight directions for 2.5 seconds |

- **Steering the dash:** jump or the up key starts it. Left, right or down held at that moment steer it. With nothing held it goes
  straight up. Holding up as well as pressing jump gives the two upper diagonals. On a stick, up only steers and Jump starts it.
- Walls are the two ends of a room and JARL's brick wall.
- **Flight:** letting go of jump drops him, landing refills it, and a small ring shows what is left. Shoot keeps him up too, so one
  thumb can roll from Jump to Shoot. Pressing jump again is the gas boost. Shooting from up there rains cards down at an angle.
- **The dive punch:** Smash in the air crosses the screen diagonally, hits hard and bounces him back up with some flight returned.
- A press just above the ground is still a jump, never a wasted free move or a wasted boost.

**Ledges.** Everyone grabs the end of a platform when he falls past it with his hands at the right height. Up, jump or a push toward the
platform pulls him up. Down lets go. Steering away means he never grabs.

## Roles and damage

The hammer is the strongest sustained close attack in the game. COACH's cards reach the furthest. The brick blaster is a real
shotgun: devastating when touching, weak at two body lengths, nothing beyond three. Two shots, then a chunky reload, and a swing of
the hammer snaps one brick back in. SPIDER has one ball, and keeping it alive is where his damage is: strike it again on its way
back, up to three times, a little harder each time. INK's taps are small and his full charge is huge.
When four different heroes play the same scene nobody should deal more than 35 percent of the damage or less than 18. COACH may deal
the least if his healing and marks make up for it. JARL is clearly the toughest hero. If he gets
too strong, tune the wall or the enemies, never his health. `tests/balance.test.ts` holds these as numbers.

## Learning the moves

- **Meet the Crew**, from the title and the pause menu: a page per hero with the role ratings and a looping card for every
  move, with its button, one sentence and its cost. Whole cards only, a page at a time: arrows, dots, a swipe or arrow keys. Try it opens the Back Room as that hero.
- **The Back Room** names every move as you do it and has a short checklist.
- The first gas boost anywhere gets its name on screen, once.
- Every hero has a full page. The Special and the links have cards too.

## Crouching

Crouching makes you small, so high shots and perfume pass over. Close hits and shots both work from down there. Shots from
a crouch stay low and slip under perfume.

- **JARL** lays his brick wall after holding down for half a second. He places the bricks himself. Only on the lane, not on
  platforms, because holding down there drops him through.
- **Cozy Camp** is COACH's Support. Any hero who crouches inside it sits down at the table. Only the drawing changes.

## Emotes

E on both keyboard layouts, a tap on your own portrait on a phone, down on the gamepad's d-pad. The gamepad's stick crouches. You
have to be standing still. An emote plays once, costs nothing, and any other button ends it at once.

| Hero | Emote |
| --- | --- |
| JARL | Snaps together a tiny brick Viking, admires it, laughs |
| COACH | Kneels at a little table and pours tea |
| SPIDER | Juggles a ball, traps it, then fixes his cuffs |
| INK | A two step, with a clap |

**Ramen for everyone:** when every player emotes close together, and there are at least two, a low table appears and they
all sit and eat for a few seconds. It is only for show. A robot friend joins in.

## Gas

Hits and food fill the meter, 0 to 100.

- **Boost**, 20: the third press in the air, leaves a damaging cloud in your color
- **Support**, 50: the hero's helping move

Cozy Camp heals 15 at once and then about 14 a second for 5 seconds, and everyone inside hits a little harder.

Clouds push stink fog back. Two colors touching make a mixed cloud that does more damage.

## The Special meter

Separate from gas, 0 to 100, with its own bar on each player card and a ring around the Special button. It fills from landing hits, from
taking hits, and most of all from helping: reviving, healing, shielding, giving a lift, or a friend standing on your card or wall.
At 100 it glows and rings, and the Special button works. Below 100 the button does nothing. It uses the whole meter.

| Hero | Signature | What happens |
| --- | --- | --- |
| JARL | Thunderclap | He calls the bolt into the axe and brings it down in one line, the way he faces. Then he is a thunder god for 6 seconds: a third taller, sparks on every hit, and nothing stops him |
| SPIDER | Kickstart | A motorbike roars in. He launches off it into a bicycle kick and volleys a blazing ball through everyone |
| INK | Full Send | A low sprint, plain arm back, tattooed arm leading and glowing. He plants his feet and a violet wave clears the lane |
| COACH | Silent But Deadly | Glasses, a seal of cards, one tap on the ground, half a second of silence, then the lane lights up green and gold |

They last 1.5 to 2.5 seconds and nothing can hurt the hero meanwhile. Pressed in the air, he drops to the ground first.

**Links.** A signature started within two seconds of a friend's joins it. The colors blend and every finish in the link hits harder.
**The Big One** happens when everyone still standing has joined, at least two of them. It replaces holding Support. Robot friends count.
Alone there is no Big One.

## Four on one screen

- Heroes stand a few pixels apart in depth. Yours is the brightest. Friends' shots and gas are fainter. One full screen effect at a time.
- Only a few enemies attack at once: three, plus one for every friend. The rest wait their turn. They come from both sides.
- Two to four people can share one screen: the keyboard or touch for the first, a gamepad each for the others. With a gamepad for
  everyone, the first gamepad joins the keyboard. Nobody can walk out of the shared picture. Robots can take any empty seat.

## Stink fog

Thick fog slows gas refill and hides hazards. It never drains health on its own. Clouds, explosions and beaten
enemies blow it away, and it creeps back. Bosses use it to change the arena.

## Toppings

After each section pick one of three, for that run only. Toppings stack. Start with twelve:

chili oil (burn), soft egg (shield), corn (bouncing shots), extra noodles (melee reach), nori (glide), garlic (bigger
clouds), butter (faster slide), bamboo (longer combo), scallion (crit chance), mushroom (bigger pickup range),
black garlic (gas on kill), pickled ginger (faster revive).

## Going down, and bowls

At zero health you sit down, dazed. A friend standing close revives you for free in two seconds. After ten seconds down, or alone,
getting up costs a bowl. The crew shares its ramen bowls and starts with three.

- **Swirls**, the pink fish cake slices, sit along clever routes. 50 make a new bowl. Food at full health turns into swirls.
- No bowls left: back to the start of the scene, or of the boss phase, with three fresh ones. Only Late Night has a real game over.
- The first time you touch something new, one short line says what it is for.

## Food

Each hero has a favorite bowl that heals them double. Any food heals anyone.

## Modes and menu

1. **Play**: Last Call, the first stage. Later: pick any cleared stage.
2. **Late Night**: survival. The old street of waves for now, marked early.
   `?scenes` opens any scene directly, with any crew, and asks how fun it was afterwards.
3. **Play Together**: host or join a room.
4. **Enter Code**: one box for room codes and secret words.
5. **Settings**

### Codes

`src/game/codes.ts` already reads them. Clearing a stage shows its word. The words are not a secret worth guarding,
so they can live in the public code.

| Word | Does |
| --- | --- |
| CLUTCH | Starts at spring |
| KATSU | Starts at summer |
| FRIDGE | Starts at fall |
| BRICKS | Starts at winter |
| NOODLE | Straight to Late Night |
| LASTBOWL | Unlocks every stage |

Entering a stage word also unlocks that stage on that device for good. The host's unlocks apply to the whole room.

### Late Night

Endless waves, a topping after each, a boss every fifth. Difficulty scales with player count. A daily seed gives
everyone the same run. The end screen makes a picture card with crew, wave, time and seed, for the group chat.
Best runs are kept on the device.
