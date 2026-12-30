# Gate 2.6: A reason to fight

Right now you pick things up without knowing why, and enemies do not care who you are. Fix both.

## 1. Enemies that make each hero shine

Everyone can beat everything. The right hero does it with style, and the game shows it with a small flash of his color. Keep Gym
Sock, Too Much Cologne and Old Cheese, and add these with full art, sound and clear warnings:

| Enemy | Does | Who shines |
| --- | --- | --- |
| Porta Potty | Armored turret. The door opens before it fires | JARL cracks the armor |
| Exhaust Pigeons | Fly high in a line and drop soot | COACH's homing cards |
| Compost Raccoon | Steals your swirls and runs | SPIDER catches him |
| Fruit Fly Cloud | Splits around single hits | INK's blasts and dash |
| Wet Dog | Soaks the lane by shaking. Crouch beside him, no Smash needed, and he joins you for a while | Anyone kind |

Waves mix them so that no single button wins. Two enemy types together should ask a different question than either one alone.

## 2. Pickups with a purpose

| Pickup | What it is for |
| --- | --- |
| **Swirls**, the pink and white fish cake slices | The everyday collectible. 50 swirls earn the crew a spare bowl |
| **Food** | Heals. At full health it becomes swirls instead, so it is never wasted. Your favorite counts double |
| **Toppings** | A power for this run. Pick one of three. The pause menu lists what you have and what it does |
| **Recipe cards** | Three hidden in each stage. See secrets below |

The first time you touch each kind, a short friendly line explains it. After that, only a small icon.

## 3. Lives are bowls

- The crew shares a stack of **bowls**, shown as little ramen bowls. Start with three, hold at most nine.
- When you go down, a friend can still revive you for free. After ten seconds, or if you play alone, it costs one bowl to get back up.
- Everyone down with no bowls left: the stage restarts from its middle in story mode, and the run ends in Late Night.
- Helping pays. Reviving a friend, healing him, or leaving food for a friend who is hurt earns swirls for the crew.
  There is no button for handing things over: food you walk past while he needs it more, and he then eats, counts.

## 4. Secrets

- Three **recipe cards** in each stage, behind clever movement, a joke, or teamwork. Twelve complete the Dandelion's secret recipe.
- Each card shows a line of the recipe and a small drawing of the crew. All twelve unlock an extra scene after the
  credits. The arcade games do not need them, see Gate 4.5.
- Build the system now with three practice cards hidden across the existing rooms. They do not count toward the twelve.
- Never hint at the ending twist anywhere before the finale. The crew checking that the smell is not theirs is fine as one
  quick joke, as in the opening scene. Nothing may dwell on it.

## 5. The Stink Report

A **Story** button on the front page. It opens a bright comic style page that anyone can read in two minutes:

1. **What happened:** six drawn panels. Closing time, the last four bowls, the terrible smell, the toppings running for it, the crew
   checking that it is not them, and four friends standing up. FIGHT STINK WITH STINK.
2. **The Fart Boyz:** one heroic line each, linking to Meet the Crew
3. **The Stinkers:** a card per enemy with a joke, how it attacks and who handles it best. Dark shapes until you have met them.
4. **The bosses:** a silhouette, a name and one teasing line each
5. **What to grab:** swirls, food, toppings, bowls and recipe cards
6. **Secrets found:** the count, never the locations

## 6. The Climb

A new room and the first bonus round: **climb or die**. The Stink rises from below and the crew races up a tower of steamers, signs,
awnings and laundry lines to clean air.

- The camera moves up and down. Rooms can be taller than the screen. Remove the ceiling where a room is tall.
- Every hero can reach the top with no gas at all. Gas is for shortcuts and rescues.
- Each hero has at least one faster route that suits his free air move.
- If the Stink catches you, you lose a bowl and float back in a bubble that a friend can pop. Alone, it pops by itself after a moment.
- A bonus round never ends a run. With no bowls left you still float back, it just costs nothing.
- Two minutes, a clear finish, a medal for time, and swirls along the risky paths.

## Done when

- `npm run check` and the build pass. Tests cover every pickup, spare bowls, game over, saved recipe cards, each enemy, and a climb by
  each hero with no gas. The replay still matches.
- The robots finish The Climb with every hero, and the playtester reports clear rates and bowls lost
- A person who has never played can say what each pickup does after one round. Check this against the on screen text, not hopes
- Phone and Mac screenshots exist of the Stink Report, each enemy and The Climb, and each has been looked at
- Blockers and majors from the reviewer are fixed, and CI is green on the PR

## Rules

Work on its own branch, decide small reversible things alone and log them, never merge or change
VERSION without a yes, run the playtester after the last balance change, run the reviewer once at the end, and finish with one
`DECISION NEEDED` message that has the PR link, steps for Mac and phone, a five minute test plan, what feels weakest, and
questions with recommended answers.
