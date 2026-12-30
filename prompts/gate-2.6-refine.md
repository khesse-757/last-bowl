# Gate 2.6, second pass: give it teeth

The owner played the first rough of Last Call. The ideas are good. It is too easy, too safe, and every fight is the same two enemies. This brief
fixes that in two parts. **Part A first, then stop so he can play. Part B only after his notes.** It wins over anything older.

What he liked and wants kept: the ramen table, the sock design, throwing things at the plates, the fire escape, the splitting up, dodging on the truck, the fondue,
the old street, the training room.

## What we take from the best run and gun games

Study the ideas, copy nothing: no names, sprites, sounds or layouts from any game.

1. **Every enemy asks one question.** One rushes you, one shoots straight, one lobs, one blocks, one flies, one blows up. Alone each is simple. Two together
   make you think. That is where the fun is.
2. **Every hit matters**, so every warning has to be fair and clear.
3. **The pace changes** all the time: sprint, fight, climb, breathe, surprise.
4. **Something big ends each scene**, and it is funny or amazing.
5. **There is often a second way**, with its own risk and its own treat.

---

# Part A: The rules, the enemies and the first three scenes

## A1. Stakes anybody understands

**Health bars stay as they are**, with the same health for each hero. No enemy, shot or boss attack ever takes a healthy hero down in one hit. The stakes go up another way:
hits hurt more, and there is less free healing. As a guide, a small hit takes about a tenth of SPIDER's health, a strong one a fifth, and the biggest, clearly warned boss attack a third.
COACH has the least health, so check that nothing takes more than half of his. The bar reacts to every hit, and flashes when it is low.

**Less protection.** Support moves no longer make you untouchable. Shields stop one hit. The safe moment after a hit is short but fair. Food is
rare enough to be a happy moment.

**Bowls are lives, and you can see it.** Big ramen bowls at the top of the screen. Start with three, plus one for each friend. Losing one smashes it on screen with a crack
that hurts. At zero: a real game over screen with a joke, how far you got, and Try again from the last checkpoint.

**Only two things cost a bowl at once: falling off, and touching the rising Stink.** Everything else goes through the health bar. You come back at the nearest safe spot, blinking for a moment.

**Swirls fill a bowl you can watch.** The pickup is twice as big, a bright spinning pink and white spiral that nobody can miss. Next to the bowls sits an empty one. Every
swirl flies into it and it fills in five steps: noodles, broth, egg, greens, steam. When it is full it slams down as a new life: **EXTRA BOWL!** Forty swirls fill it. Explain it once, in
one line, the first time.

**Toppings are powers you can see.** Walking into one shows its name and what it does in big letters for two seconds: CHILI OIL, YOUR HITS BURN. Then your hero visibly
has it, burning shots included, and its icon stays on your card. If a power cannot be noticed while playing, make it stronger.

**One language for danger, everywhere.** Red glow means do not touch. Gold stars and a panting tongue mean hit me now. Bosses, enemies and machines all use it.

**Spice level** in the menu: Mild, Spicy, Ring of Fire. Spicy is the default and is meant to beat you a few times.

**No rating card in the real game.** It belongs only to `?scenes`.

## A2. New enemies, with real art

Each has its own shape, sound, warning and joke. All work on flat ground, on platforms and in Late Night.

| Enemy | Question it asks | How it fights | How to beat it |
| --- | --- | --- | --- |
| **Gym Sock** | Can you handle a rush? | As now, faster in groups, some drop from above | Anything |
| **Too Much Cologne** | Where will you stand? | Sprays, then backs away and throws a bottle that bursts into a cloud | Rush him between sprays |
| **Stink Bug** | Can you dodge a shot? | A beetle in a tiny helmet. Kneels, aims with a visible line, fires three straight pellets. Takes cover | Jump or duck, then close in. Outrange him with cards |
| **Compost Raccoon** | Can you keep moving? | Pops out of bins and lobs rotten eggs in an arc. A shadow shows where they land. Steals swirls if ignored | Hit the egg back, or catch him |
| **Lid Rat** | Can you get around it? | Marches behind a trash can lid that stops everything from the front, and shoves | From above, from behind, a bouncing ball, or a hammer that splits the lid |
| **Little Duster** | Are you looking up? | A tiny helicopter that drops pine fresheners in a line and tilts to strafe | Shoot it, jump on it, or let it crash into others |
| **Bean Can** | Will you panic? | Hisses, sprints, and explodes. Hurts everybody, enemies too | Knock it back at them. The best joke in the game, so make the sound count |
| **Fruit Fly Cloud** | Which attack do you use? | Splits around single shots and closes in | Gas, wide swings, blasts |

- They come from doors, bins, windows, manholes, vents, ropes and the sky, from more than one direction, and always from something you can see.
- Up to 8 in view alone and 10 with four, but never more than 3 kinds at once, and shots stay readable.
- Small ones still fall in one or two hits. The danger comes from combinations, not from thick skin.
- Put every one of them in the training room, on buttons, so players can practice against each.

## A3. JARL's Sky Hammer

Smash in the air. He hangs for a beat, hammer high, then drops like a building. A shockwave runs both ways along the ground, and it is stronger from higher up. It
splits lids, crates, weak floors and enemies underneath. As thunder god it calls down a bolt. It is his answer to COACH's dive.

## A3b. SPIDER's ball is always somewhere

Today `cast.ts` draws the ball at his feet only while he is free and on the ground. The moment he jumps, kicks, tackles, crouches or gets hit it vanishes, then
pops back. Give it one home at all times, and never show two:

- **Standing:** under his foot, with small rolls and taps. **Running:** dribbled just ahead, touched in time with his steps.
- **Smash kicks and the tackle:** the ball stays with him, stepped over, dragged back or flicked up as part of the move. It is not thrown unless he presses Shoot.
- **Jumping and crouching:** held between his feet, or trapped under his foot. **Hurt or down:** it rolls loose beside him, and he collects it when he is up.
- **Kicked away:** gone from his feet, and visible in the world until he traps it. His standing pose without the ball looks different, waiting for it.
- **Car, bike and emote:** it rides along, or he juggles that same ball.

Test it: at every moment of every move there is exactly one ball per SPIDER, on him or in the world. Look at a strip of frames for each move.

## A4. The opening

**The booth.** Keep the table and the look around. Then something really goes wrong:

1. The lamps flicker. A wall of green rolls in through the roof and the windows burst. The Stink has a face for one second.
2. The toppings are swept out of the pot and off into the night, screaming.
3. JARL flips the table and it becomes cover. About 40 seconds of real fighting in the shop: socks through the windows, a cologne guy at the door, a Little Duster through the
   hole in the roof. Lanterns can be dropped on heads.
4. The Stink sucks the last light out of the kitchen door. The crew looks at each other and runs off the right side of the screen, straight into the kitchen. No menu, no card, no pause.

Scenes always flow into each other like this.

**The kitchen.** The same idea, meaner. Enemies come from the vent above, the freezer behind, the hatch in the middle and the sink. Raccoon in the bin, Lid Rat with a pot lid, Bean Cans
rolling off a shelf. Plates come at you and **can be hit back**, which is the best way to win. It ends with a small boss:

> **The Dishwasher.** A steaming machine that has eaten too much. It fires plates high and low, sprays a floor of hot foam, and opens its door to swallow someone. Hit plates back into
> its mouth until it chokes, then finish it.

## A5. The fire escape

Twice as long, about two minutes, and a real climb.

- **The Stink kills on touch.** It rises, spirals and lunges, always in sight, never unfair. The screen, the sound and the heroes all react as it gets close.
- **Three moods.** A sprint straight up. A stretch of long leaps from one side of the screen to the other, with wall kicks, swinging signs and moving window washers. A
  blocked landing where you must break crates and grates while it climbs toward your feet.
- Some footholds crumble. Some doors open and hit you. Stink Bugs shoot from windows, raccoons throw from balconies. Never more than the climb can carry.
- Two ways up in at least two places. The risky one has swirls, or a hidden bowl.
- Checkpoints at each mood. With friends, anyone who falls behind returns in a bubble that a friend pops, and it costs a bowl only if the Stink got him.
- At the top, a small boss:

> **The Crop Duster.** A rusty helicopter flown by a very proud raccoon. It strafes, drops pine freshener bombs and blows you toward the edge with its rotor. Its engine opens
> after every dive. Hit bombs back, slam it from above, or hang from its skids. It crashes in a way worth watching, and the crew jumps from the wreck to the rooftops.

## A6. Late Night on the old street

He loves this one. It is where the enemies prove themselves.

- Add height: porch roofs, a parked van, a lamp post you can climb. Manholes and rooftops become doors for enemies.
- Every wave has a title and an idea: BEANS. LOOK UP. LIDS AND EGGS. RUSH HOUR. A small boss every third wave, the Old Cheese every sixth.
- With more players the fight spreads over the street and the roofs instead of piling up in the middle.
- Lives, swirls and toppings use the new rules, and the end screen shows how far you got and the best run.

## A7. Nothing important is a rectangle

Backgrounds may stay simple. Everything you can hit, stand on, press, break, collect or die from gets a real drawn sprite with a clear outline: crates, levers,
plates, doors, platforms, hazards. Breakable things look breakable, and important ones glint.

## Part A is done when

- `npm run check` and the build pass. Tests cover health, that no attack takes a healthy hero down in one hit, bowls, game over, one touch falls, each new enemy, Sky Hammer, SPIDER's one ball, both small bosses and the climb. The replay still matches
- On Spicy, a robot alone, with 300 ms reactions and human aim errors, loses two to five bowls over the three scenes with every hero. Nobody finishes without
  a scratch. Nothing that kills comes without a warning of at least 450 ms
- Real key press play of all three scenes, start to finish, alone. Say how often you died and to what
- A screenshot of each enemy, each small boss, each scene alone and with four, and the lives display, all looked at
- The reviewer has run once and blockers and majors are fixed. CI is green on PR #5

**Then stop** with a `DECISION NEEDED` message: how to play it, the training room buttons, what killed you most, your honest rating of each scene, what still
feels easy or dull, and questions with recommended answers. Do not merge. Do not start Part B.

---

# Part B: The rest of Last Call

Wait for the owner's notes on Part A.

**The rooftops** get one clear goal: **ring the four dinner bells.** Huge, golden, easy to spot, counted on screen, with an arrow to the nearest. High road and low road both matter, and
alone you never walk the same ground twice. When all four ring, a billboard falls and becomes the bridge. Then **Big Coo**, a pigeon the size of a car who is furious about the noise.

**The noodle truck** gets fixed first: today nobody who jumps from a scooter reaches the deck. Then it gets good. Boarders climb over the sides, land from bridges and throw hooks. Little Dusters
and Bean Cans join in. **Falling off costs a bowl.** Signs, barriers and tunnels keep coming, and they hit enemies too. SPIDER's motorbike ride stays. The small
boss is **The Road Hog**, a boar on a chopper who rams the truck and jousts with a plunger.

**The block** keeps the splitting up. Three floors, three stink machines that look and act nothing alike and cannot be missed: one behind lids, one that breathes, one that runs. Add Porta Potty,
whose door opens before it fires, and Wet Dog, who joins you if you crouch beside him. The small boss is **Mama Dumpling**, long past her date, who bounces through the floors.

**Bonus round: Clear the Air.** No attacks, only farts. A room thick with stink, crates to pop, tanks of fresh air to burst. Bounce from boost to boost without landing for a
bigger chain. Forty five seconds, a medal, swirls. Short, loud and stupid.

**The Old Cheese** loses the slope. First fight on flat ground between two walls, with quicker, trickier patterns. Red when he is dangerous, gold and panting when he is open. Halves with
short turns. The fondue stays the star.

**Second ways:** at least two scenes have a hidden or harder route that skips to a different place and pays well.

## Part B is done when

The same proof as Part A for every scene, plus: robots alone lose five to nine bowls over the whole stage on Spicy, and the stage runs seven to ten minutes.
