# Gameplay

A journey to the right, and up, and down, made of short scenes that each do one new thing. A side view: run, blast stinky
things, brawl whatever gets close, spend gas at the right moment. A stage is about eight scenes and takes five to eight minutes,
boss included. The old street of waves is only Late Night now, one of the machines in Arcade.

## Rules for every scene

1. One new idea each, 30 to 75 seconds long. You can say it in five words.
2. The place changes every scene: shape, height, speed or rules. At least half the scenes use height for real.
3. Enemies come from somewhere you can see: a door, a bin, a manhole, a window, a vent, a rope, the sky. More than one direction is good.
4. At most 8 enemies in view alone and 10 with four players, and never more than 3 kinds at once. Small ones fall in one or two hits. The
   danger comes from combinations, not from thick skin.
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
Settings: keyboard layout, button size, left handed layout, screen shake, flash reduction, a Sound switch, and volumes for music, effects and farts.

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
| COACH | Double jump and Card Flight | A second jump. Hold Jump on any jump and the cards slide in under him: he floats for 2.5 seconds, both hands free |

- **Steering the dash:** jump or the up key starts it. Left, right or down held at that moment steer it. With nothing held it goes
  straight up. Holding up as well as pressing jump gives the two upper diagonals. On a stick, up only steers and Jump starts it.
- Walls are the two ends of a room and JARL's brick wall.
- **COACH's jumps:** three presses, three jumps. Jump, Jump again for a double jump, Jump again for the gas jump.
- **Floating is a long press on any of them.** Still holding Jump near the top of a jump slides the cards in under him, and holding it while he falls
  brings them at once. Then he can let go: the stick steers him in eight directions. A tap while he floats uses the next jump he has left,
  and another long press floats again. With no jumps left, holding Jump rises. A quick tap never floats by accident. Smash or a double tap of down dives. Landing or an empty tank ends it,
  and the cards flicker before they give out. Only the gas jump costs gas. Shooting from up there
  rains cards down at an angle.
- **Aim Help, for everybody:** shots bend toward the nearest target in a wide cone ahead, up or down, and a small mark shows which one. JARL's bricks and
  INK's blasts lean on it most. It is on from the start and can be switched off in Settings.
- **The dive punch:** Smash in the air crosses the screen diagonally, hits hard and bounces him back up with some flight returned. Jump pulls him out of it.
  Every next dive before he lands does half of the one before, gives no flight back and does not protect him. A boss bounces him away. Landing resets it.
- A press just above the ground is still a jump, never a wasted free move or a wasted boost.

**Ledges.** Everyone grabs the end of a platform when he falls past it with his hands at the right height. Up, jump or a push toward the
platform pulls him up. Down lets go. Steering away means he never grabs.

## Roles and damage

The hammer is the strongest sustained close attack in the game. COACH's cards reach the furthest. The brick blaster is a real
shotgun: devastating when touching, weak at two body lengths, nothing beyond three. Two shots, then a chunky reload, and a swing of
the hammer snaps one brick back in. SPIDER has one ball, and keeping it alive is where his damage is: strike it again on its way
back, up to three times, a little harder each time. Holding Shoot charges the Punt, his one heavy shot. Nobody may do more than one and a half times his normal
damage by repeating one thing. INK's taps are small and his full charge is huge.
When four different heroes play the same scene nobody should deal more than 35 percent of the damage or less than 18. COACH may deal
the least if his healing and marks make up for it. JARL is clearly the toughest hero. If he gets
too strong, tune the wall or the enemies, never his health. `tests/balance.test.ts` holds these as numbers.

## Learning the game

Nothing pops up, asks or starts by itself. A new player either chooses Training or hops right into the story, and the story is the same for everybody.

**Training is noodle school.** The cook teaches it in the Back Room, with a ladle.

- **Learn to play**: six lessons, three minutes in all. A lesson is one picture, at most five words, the real button of the device and a glowing place to
  do it. It goes on the moment you have done it. Nobody can lose.
  1. Feet: walk, jump on a shelf, your hero's own air move
  2. Hands: smash a bag three times, shoot a lantern
  3. Gas: watch it fill, boost up, clear a cloud
  4. Danger: red means move, gold stars mean hit it now. One sock, then one Stink Bug, slowly
  5. Special: the bar fills, the button lights up, everything flies
  6. Friends: one goes down, you pick him up, you eat together
- At the end a diploma with your hero on it, CERTIFIED FART BOY. It hangs in the school from then on. Then one big button, Dinner is ready, to level 1. Next
  to it Continue, if there is a story to go on with, and the Play menu.
- **Hero moves**: every move that only he has, one after the other, with its name on the board and a belt at the end. It takes about a minute and a half.
  JARL: Hammer Combo, Quick Reload, Hammer Vault, Sky Hammer, Brick Wall, Belly Laugh, Thunderclap. SPIDER: Volley Combo, Flick Jump, Wall Kick, Keep It
  Up, the Punt, Meteor Punt, Spider Run, Kickstart. INK: Dance Combo, Full Charge, Petal Dash, Living Ink, Full Send, Open Road. COACH: Gadget Combo,
  Double Jump, Card Flight, Card Rain, Dive Punch, Cozy Camp, Silent But Deadly. A test compares the list with his page in Meet Everybody.
- **Drills**: a short round for each enemy and its answer, in five words. Three small ones or one big one, against the clock, and a hit costs two seconds.
  Everybody who finishes has bronze, silver and gold are faster. Try it in Meet the Stink leads here. Nobody can lose.
- **Free practice**: the Back Room. One button, Call somebody, opens the enemies as a neat grid. The list of moves shows three at a time. Nothing covers
  the health bars. It names every move as you do it.

**How to Play** is one page of moving pictures. It lives in Training and in Pause. **Meet Everybody** has two tabs: the crew, a page per hero with a looping
card for every move, and the Stink, a page for every enemy and boss. The first gas boost anywhere gets its name on screen, once.

## Crouching

Crouching makes you small, so high shots and perfume pass over. Close hits and shots both work from down there. Shots from
a crouch stay low and slip under perfume.

- **JARL** lays his brick wall after holding down for half a second. He places the bricks himself. Only on the lane, not on
  platforms, because holding down there drops him through.
- **Cozy Camp** is COACH's Support. Any hero who crouches inside it sits down at the table. Only the drawing changes.

- **Sky Hammer** is JARL's Smash in the air. He hangs for a beat, hammer high, then drops like a building. A shockwave runs both ways along the
  ground, stronger from higher up. It splits lids, crates and weak floors. A thunder god calls down a bolt with it.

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

Cozy Camp heals friends 9 at once and then 5 a second for 5 seconds, and everyone inside hits a little harder. Whoever pitched it gets a fifth of that.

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
| INK, in the air | Open Road | His motorbike catches him, slams down, rides out through everyone and comes back from behind. As strong as Full Send |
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

Powers you can see. Walking into one says what it gave you in big words over your head: BURNING HITS, SHIELD, BIGGER GAS. Then your hero wears it, and its
icon stays on your card. Chili oil makes his hands glow and puts the fire on what he hits. Flames on a body mean only that this body burns.
For that run only, and they stack. Playable now: chili oil (your hits burn, and so do your shots), soft egg (stops one hit, comes back), garlic
(farts twice the size). The full list:

chili oil (burn), soft egg (shield), corn (bouncing shots), extra noodles (melee reach), nori (glide), garlic (bigger
clouds), butter (faster slide), bamboo (longer combo), scallion (crit chance), mushroom (bigger pickup range),
black garlic (gas on kill), pickled ginger (faster revive).

## Danger, in one language

- **Breakable** things are cracked planks with light in the gaps, nails popping and dust falling. **Pressable** things are chunky, gold rimmed and bob until used.
- **One line at the top says the job**, with a count, and an arrow at the edge points to the next one.
- **MISS** in big letters means that attack does not work on this one.
- **Red glow** means do not touch. It is on every enemy, machine and boss for as long as it hurts to touch it or an attack is on its way.
- **Gold stars and a panting tongue** mean hit me now.
- Every attack that can take health is announced at least 450 milliseconds before it lands.

## Stakes

- Health per hero stays as it is. A small hit takes about a tenth of SPIDER's health, a strong one a fifth, the biggest boss attack a third. Nothing
  takes more than half of COACH's. `src/sim/danger.ts` caps it and a test holds it.
- The bar shakes on every hit, shows what was just lost in white, and flashes when it is low.
- Support moves do not protect whoever does them. A shield or a soft egg stops one hit. The safe moment after a hit is 0.75 seconds.

**Spice level**, in the menu and in Settings. It changes how hard hits land, how fast enemies come back for more and how much food there is.
It never changes their health.
On the fire escape, Mild also slows the rising Stink to seven tenths, lets it sink back further after a catch, and gives its arm longer rests.

| | Hits | Pace | Food |
| --- | --- | --- | --- |
| Mild | 0.65 | 0.85 | double |
| Spicy, the default | 1, in the journey 1.18 | 1, in the journey 1.1 | rare |
| Ring of Fire | 1.3 | 1.2 | almost none |

## Bosses and a crew

- Alone, every hit stops a boss for a moment. With two or more he takes such a pause only about twice a second, so nobody can hold him still.
- Crowd him and he gets fed up. He shakes for 0.4 seconds, throws everybody close by a few steps away, which does not hurt, and jumps to where there
  is room. Whoever flies or drives (Crop Duster, Big Coo, Road Hog) gets away in his own way. Then he goes on with his moves.
- Dizzy is your turn: the first 1.3 seconds of it nobody can cut short.
- A boss who is hit turns to silver for a blink, with a pause after it. One plume at a time in one place. Hits of friends on other screens are small sparks.
- The numbers are in `src/sim/breakout.ts`. `node tools/bosses.mjs` plays every boss with one, two and four robots.

## Going down, and bowls

At zero health you sit down, dazed. A friend who stands close and does nothing else gets you up for free in 2.4 seconds, **once in every
life**. The next fall costs a bowl at once. So does waiting too long for the first help: six seconds, or 4.5 with three or four in the crew.
Alone, every fall costs a bowl. A new bowl or a new scene gives you your one free help back. Bowls are lives and the crew shares them.

- **Start** with three, plus one for each friend. At the top of the screen: one big ramen bowl and a big number, x3. It shakes and counts down when one is
  lost, and counts up with a jingle when one is won. The ember of the old pot glows beside it.
- **Two things cost a bowl at once:** falling off, and touching the rising Stink. You come back at the nearest safe spot, blinking.
- **None left:** a game over screen with a joke, how far you got, and Try again from the last checkpoint with full bowls.
- **Fish cakes**, white slices with a pink swirl, hop and glint along the way. The count is beside the lives, 23/40. At forty they all jump into a bowl, it
  slams down, and +1 LIFE fills the screen for a moment.
- **Food is health** and nothing else. Whoever is full leaves it for somebody who needs it.
- The first time you touch something new, one short line says what it is for.

## Food

Each hero has a favorite bowl that heals them double. Any food heals anyone.

## Modes and menu

The title is a board like the one in a ramen shop: four big ones and two small ones. The big word is always plain, the course is the joke under it.

| Big button | Under it | What it is |
| --- | --- | --- |
| **Play** | Main course | The story, Last Call. It goes on where you were. Level Select lives in here |
| **Training** | Starters | Learn to play, hero moves, drills, free practice, How to Play |
| **Arcade** | Side dishes | Short games for a high score |
| **Play Together** | To share | Host gives a code, a link and a QR code. Join takes the code, and every secret word in the same box |

Small: **Meet Everybody** and **Settings**. Every screen is at most two taps from playing, works with a finger, keys and a gamepad, and has one clear
way back. On a phone menus are sideways, see below. They are also laid out for upright and sideways phones, tablets and desktops, never shrunk to fit. The sizes are in `prompts/gate-3.5.md`.
On a phone on its side the board is a slim list on the left with only the plain line, and the two small ones are in the sky, so nobody in the picture is covered.
Every page that starts something stands on four columns. What is chosen has a cream frame, and the one button that starts it is gold. No other highlights.
The title never scrolls. What you tap is at least 44 pixels high, and no word is smaller than 12.
`?scenes` opens any scene directly, with any crew, and asks how fun it was afterwards. Only there.

### Music is a vibe

Settings, and the speaker button held down. **Arcade** is the default, then **Lo-fi** (the six songs of Gate 2.9), **Original** (the first loops) and
**Just the game** (only the sounds). A new vibe is one more entry in `src/audio/vibes.ts`. Choosing one plays it at once, on the beat.

### Play Together

The lobby is the booth at the shop. Whoever joins drops into his seat with his own sound, picks a hero, and can show off. The same hero twice is
fine. The host picks the level, the spice and whether robots take empty seats. When everybody has pressed Ready, chopsticks count down. After a
run everybody is back in the booth with the same code.

- Everybody has his own camera. A friend outside of it looks in from the edge, red when he needs help.
- Two people can share one device. Only those two stay on one screen together.
- Anybody can take a break: ten seconds, once a minute. If the host looks away, everybody waits for six seconds at most.
- Whoever drops out becomes a robot until he is back, the host as well. Then a friend is the host by himself, nobody presses anything, and the game goes on
  right where it was.
- Skip needs everybody, and shows how many want it. The host can hold it for two seconds.
- The last fart waits for everybody, or five seconds after the first one.
- Boss warnings are a third of a second longer than alone, so they stay fair for somebody far away.
- A best wave counts for every device that was there, in the list for that many people.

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

### Arcade

A corner of the shop with arcade machines. Each has a little moving picture, one line, your best score and a medal. Scores for each hero and each crew
size stay on the device. Another machine is one more entry in a list.

- **Late Night**: the street and its waves, below. The first three waves are a warm up.
Rooftop Rush, Clear the Air and Sock Storm share one set of rules:

- **Exactly one minute**, and **the same minute every time** for each crew size. The clock never gets anything back.
- After it: how many of how many, the longest chain, and a strip of the minute with a mark for every miss. Then **Again**, big, and you play in under a second.
- **Four house scores** on every board: the Cook (bronze), the Champ (silver), Big Coo (gold), the Stink (perfect). The next one you have not beaten shows while you play.
  Beating the Stink puts a trophy in the window of the shop on the title.
- Somebody new gets 30 to 50 percent, a good player 80. Perfect takes practice and is possible with every hero.

**Rooftop Rush: get them all.** The picture runs to the right, a little faster every twenty seconds. One hundred lanterns in patterns show the way. Touching pops them
and gives a little gas. Falling costs two seconds and every lantern you flew past. Missing one breaks the chain. A faint ghost of your best run comes along. At the end
waits a golden lantern, if you missed fewer than ten.

**Clear the Air: fly well.** Hold Jump to fly, the stick steers, let go and you sink. Smash, or any other button, dashes and bursts stink. Six skies of ten seconds, a hundred
stinkers, always the same. A burst gives a little gas and the next note. A whole sky without touching the floor counts double. Touching stink without a dash breaks the chain and makes you cough.

**Sock Storm: cash in.** Hits fill a laundry basket over your head. A hit spills it, Support cashes it in after half a second. A move you did not use in your last two hits raises the
multiplier, up to x10. Socks in the air count double. At x5 and x10 a golden sock comes: catch it, and nothing spills for six seconds. A cash in during the last second counts triple. Health and going down are real.

### Time

Every level has a time, and a story played from the first level has a total, also when it goes on another evening. Only playing counts: no pictures, pauses or
ways between levels. Trying again counts. The clock is small at the top in the middle and on from the start: this level large, the whole story small under it. A level from Level Select
shows only its own time and your best. It is gold while you are ahead of your best. The best time of the whole story stands on Play.

### The top of the screen

One desk (`src/ui/desk.ts`) gives every text its place and lets one big text speak at a time, the most important one first. Nothing covers anything, every word fits its box with at
least 6 pixels on each side, and a test measures it.

### Phones are sideways

After the first tap the game is sideways and stays sideways, menus as well. Where the phone does not turn by itself, we turn the picture and the touches. Settings has
**Menus: Sideways / Turn with the phone**.

### Late Night

The old street with height: porch roofs, a parked van, a lamp post to climb. Manholes, doors and rooftops let enemies in. Every wave has a title and one
idea: BEANS. LOOK UP. LIDS AND EGGS. RUSH HOUR. A small boss every third wave, the Old Cheese every sixth. With more players the fight spreads over
the street and the roofs. Bowls, fish cakes and toppings work as in Last Call. Later: a daily seed gives everyone the same run. The end screen makes a picture card with crew, wave, time and seed, for the group chat.
Best waves are kept on the device: overall, for
each hero alone, and for crews of two, three and four.
