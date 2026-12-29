# Gameplay

Run right, blast stinky things, brawl whatever gets close, spend gas at the right moment. One ground lane with
platforms, like Metal Slug. A stage takes six to eight minutes, boss included.

## Controls

| Input | Phone, landscape | Keyboard | Gamepad |
| --- | --- | --- | --- |
| Move and aim, 8 directions | Floating left stick | WASD or arrows | Left stick |
| Attack: shoots at range, brawls up close | Button 1, hold to repeat | J | X |
| Jump, then gas boost in the air | Button 2 | Space | A |
| Special | Button 3 | K | Y |

Down crouches on the ground. On a platform a tap of down only ducks, and holding it a moment drops you through. Down plus
jump drops at once. Portrait shows a friendly "turn your phone" screen.
Settings: button size, left handed layout, screen shake, flash reduction, music and effects volume, fart volume.

## Crouching

Crouching makes you small, so high shots and perfume pass over. Close hits and shots both work from down there. Shots from
a crouch stay low and slip under perfume.

- **JARL** lays his brick wall after holding down for half a second. He places the bricks himself. Only on the lane, not on
  platforms, because holding down there drops him through.
- **Cozy Camp** is still COACH's special. Any hero who crouches inside it sits down at the table. Only the drawing changes.

## Emotes

E on the keyboard, a tap on your own portrait on a phone, down on the gamepad's d-pad. The gamepad's stick crouches. You
have to be standing still. An emote plays once, costs nothing, and any other button ends it at once.

| Hero | Emote |
| --- | --- |
| JARL | Snaps together a tiny brick Viking, admires it, laughs |
| COACH | Kneels at a little table and pours tea |
| SPIDER | Juggles a ball and fixes his cuffs. Next gate. |
| INK | A two step. Next gate. |

**Ramen for everyone:** when every player emotes close together, and there are at least two, a low table appears and they
all sit and eat for a few seconds. It is only for show. A robot friend joins in.

## Gas

Hits and food fill the meter, 0 to 100.

- **Boost**, 20: second jump, leaves a damaging cloud in your color
- **Special**, 50: the hero's big move
- **The Big One**, 100: everyone alive holds Special together, clouds merge, the screen clears. Solo needs only you.

Clouds push stink fog back. Two colors touching make a mixed cloud that does more damage.

## Stink fog

Thick fog slows gas refill and hides hazards. It never drains health on its own. Clouds, explosions and beaten
enemies blow it away, and it creeps back. Bosses use it to change the arena.

## Toppings

After each section pick one of three, for that run only. Toppings stack. Start with twelve:

chili oil (burn), soft egg (shield), corn (bouncing shots), extra noodles (melee reach), nori (glide), garlic (bigger
clouds), butter (faster slide), bamboo (longer combo), scallion (crit chance), mushroom (bigger pickup range),
black garlic (gas on kill), pickled ginger (faster revive).

## Going down

At zero health you sit down, dazed. A friend standing close revives you in two seconds. If everyone is down the
section restarts. Solo has three lives and one free get up per section.

## Food

Each hero has a favorite bowl that heals them double. Any food heals anyone.

## Modes and menu

1. **Play**: story, solo or with friends. Pick any cleared stage.
2. **Late Night**: survival in the Dandelion's parking lot. Open from the start.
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
