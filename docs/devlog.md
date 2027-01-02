# Devlog

Newest last. Plain and honest. Becomes a blog post.

## 2026-12-29. Gate 1, the look

**Goal:** prove the game can look special before building it. One street, two ways of making JARL, one gas cloud.

**The street** is painted by a Python script. Every brick, shingle and leaf cluster is placed on whole pixels, in about half
a second. Six layers slide at different speeds. All layers together weigh under 90 KB.

**One shader pass does the magic.** The world is drawn at 270 pixels tall, then lamps, gas glow, stink fog and gas are all
worked out in one pass at that small size, then scaled up by a whole number. The heavy math runs on about 170,000
pixels instead of several million. That is why it holds 60 on a slowed browser.

**Dead end: gas that looked like fire.** The first cloud was brightest where it was thickest. Orange plus a white core
is an explosion. The fix was to light the shape of the smoke, like a hill, and let thickness only decide how solid it is.

The independent reviewer then said orange still looked like lava, and was right: its shadows were pure red. Warm smoke now
gets mauve shadows.

**Dead end: grey fog.** Yellow green over a blue sky averages to grey. The shader now finds the dull pixels and pushes
their color back out.

**The bake off.** Both routes share one set of poses, one palette and the same hand typed face, so only the drawing
differs. Route A builds JARL from balls and tubes in Blender and turns 4x renders into pixels by majority vote. Route B
places shaded shapes and typed pixels straight on the grid. They came out much closer than expected.

**JARL's hair took five tries.** Big round curls: a turban. Smaller curls with dark centers: leopard print. Calmer curls:
the owner said colonial wig. A long viking mane: not him. Short curls close to the head: a person. Lesson: at 54 pixels,
the outline of the hair decides who it is.

**Numbers:** JARL is 29 drawings per route. A full art rebuild takes about 20 seconds, most of it Blender and packing.

![Both routes](art/gate-1/jarl-side-by-side.png)
![The crew](art/gate-1/crew.png)

### Gate 1, after the owner played it

The owner picked Route B and sent seven notes. Before and after: `docs/art/gate-1/crew-before-after.png`.

- **JARL** lost about 4 pixels of hair and went from light red to reddish brown. The beard now carries the copper alone.
- **SPIDER** took four tries. Diagonal waves looked like a helmet, long sweeping bands looked like a turban, and short
  separate locks with loose tips finally looked like hair.
- **INK**'s cap got a brim behind his head and a violet strap over the opening.
- **Gas** was rebuilt. Lighting a noise pattern gave marble, then crystal. Now the smoke is a heap of round balls, and a
  ball only exists where there is gas under its middle, so every edge is round.
- **The lane** went from orange brick to plum. Boots and warm outlines stand out without touching the heroes.

## Gate 2: the feel

**Order of work.** One hero, one room and one dummy first, pushed the same day so the owner could try it. Everything else
came after.

**What makes a hit feel heavy** is mostly waiting. Both sides stop for 60 to 100 ms, the screen kicks in the direction of
the swing, and only then does the foe fly. All three grow with the hit.

**Bug that looked like balance: the button that did nothing.** Robots stood still for 19 seconds with a full meter,
holding Special. The press had come in the middle of a swing, its buffer ran out, and holding was never checked again. A
person would have hit the same wall and blamed the phone.

**Bug that looked like a stalemate.** Too Much Cologne sprayed a wall that outlasted the wait before his next one. COACH
stood outside throwing cards into perfume forever. The robots found it in the first run.

**Tuning with robots.** The robot sees everything a quarter of a second late and aims badly. At first it won every run
in one minute without being touched. The robot's skill stayed fixed and the game moved. After five rounds the first try
rate on the boss landed between 40 and 60 percent for all four crews.

| Crew, first try on the boss | Before | After, 240 runs each |
| --------------------------- | ------ | -------------------- |
| JARL alone                  | 100%   | 50%                  |
| COACH alone                 | 100%   | 56%                  |
| Two players                 | 100%   | 53%                  |
| Four players                | 100%   | 56%                  |

The playtester found the robot reacting one step too fast, so these numbers were measured again after that fix and
after crouching came in. It also
showed that 40 runs are too few: the same settings gave JARL anything from 30 to 57 percent.

A robot is not a friend with a phone. These numbers say the crews are even. They do not say the game is fun.

**The camera lost everybody.** It followed the middle of the crew. Two heroes at opposite ends of the street meant a lovely
view of an empty road.

**Drawing COACH.** His standing drawing was approved, so his jacket is cut from it and laid down row by row, each row pushed
by whole pixels. He leans without a single blurred pixel.

![Boost](art/gate-2/boost.png)
![The cheese warns](art/gate-2/cheese-warning.png)
![The rooftop](art/gate-2/rooftop.png)

**What the reviewer caught.** Ten things, no blockers. The best four: the tuning drawer ignored fingers while a room was
running. Holding Hit skipped the game over screen, because dying with your thumb on Hit is how everybody dies. The cheese
liked to warn from off screen and then roll in. And with enough gas JARL left the picture through the top, which was funny
once. All ten are fixed and the rules among them have tests.

### Crouch and emotes

- **JARL got too good by sitting down.** His wall used to appear whenever he stood still. Once robots laid it on purpose his
  first try rate jumped from 52 to 65 percent. He lost some health at first, then got it back: the wall and the cheese
  took the change instead.
- **Perfume had to leave the floor.** Ducking under a cloud that touches the ground looks like a bug.
- **Dead end:** the tests all passed while the game did not start. Portrait taps asked for the screen size before there was
  one. Only opening the real build showed it.
- **The best feature is useless.** Everybody emotes, a table appears, and four friends eat noodles in the street.

![Ramen](art/gate-2/ramen.png)
![The Viking](art/gate-2/emote-viking.png)
![Ducking](art/gate-2/duck.png)

### The feel pass

- **The game used to choose for you.** One Hit button swung or shot depending on distance. It tested fine and felt wrong:
  the button did a different thing than the thumb meant. Now there are two.
- **The gun was better than the hammer.** Standing on top of a target, JARL's bricks did 48 damage a second and his hammer 42. Nobody would have swung it.
- **Eight bits were full.** Input is 16 bits now, in snapshots and replays too, with room for the Special.
- **A wall that hardly cracked.** Socks used to hop over it or sit on it for free. They chip it now.
- **One lost picture stopped the game.** A tiny test server dropped a request and the page gave up. It now survives losing
  every picture twice.

- **A hidden bug was doing the balancing.** Holding Smash swallowed most Support presses, so robots hardly ever laughed.
  With that fixed, JARL's crews won 71 to 77 percent. His health stayed. The cheese slams harder, gets dizzy for less
  time, and walls take longer to come back.
- **More enemies is not harder.** Two extra socks a wave never reached COACH. Arriving faster did it.

| Damage per second            | Before | After |
| ---------------------------- | ------ | ----- |
| JARL, hammer                 | 42     | 53    |
| JARL, bricks up close        | 48     | 17    |
| COACH, gadget                | 31     | 19    |
| COACH, cards up close        | 31     | 34    |
| COACH, cards from 160 pixels | 31     | 36    |

![Meet the Crew](art/gate-2/meet-jarl.png)
![Natural 20](art/gate-2/natural-20.png)
![The Back Room list](art/gate-2/back-room.png)

**Half a card is not a hint.** Meet the Crew scrolled, and cut cards were meant to show it. The owner saw broken cards. It has pages
now, and each page picks the largest pictures that still fit.

## 0.2.1: phones as they are

- **The owner opened it on a real phone** and found what no emulator had shown: the browser's toolbar eats a quarter of a sideways
  screen, and nobody likes being told to turn their phone.
- **Turning the game instead of the player.** If the lock is refused, the whole page part is turned with one CSS transform, and
  one function puts every finger in the right place. Menus, sliders and swipes came along for free.
- **An old bug fell out.** After a turn the picture kept its first width and left a black strip. It had always done that. The old
  "turn your phone" cover hid it.
- **Firefox went full screen for real** in the test and quietly tested a desktop size four times. Refusing it on purpose gave the
  sizes we wanted, and tested the refusal too.

![The first screen, upright](art/gate-2/start-upright.png)

## Gate 2.5: the full crew

- **One rig, four people.** SPIDER and INK share a skeleton and nothing else. JARL lands with everything he has, COACH with a nod.
- **The second jump became a person.** JARL hits the air until it throws him up, SPIDER stamps on a ball, INK dashes in eight
  directions, COACH stands on a card. The fart boost moved to the third press.
- **Bricks, one by one.** JARL's axe is a grid of bricks that turns with the blade and is uncovered from the handle outward. The first
  version had his arm across his own face for the whole show. Moving his hand 17 pixels fixed it.
- **Half a second of nothing.** COACH taps the ground and the game turns its own sound off. It is the loudest moment in the build.
- **A signature needs its own light.** Darkening the street and leaving the fighters lit did more than any drawing. With four at once
  it was soup, so only one of them ever gets the whole screen.
- **The robot that moved the camera.** With four on screen the street kept sinking behind the thumb buttons. A robot friend jumped,
  and the camera made room for his head. Now only people at the screen can do that.
- **Buttons on top of buttons.** The seats screen looked fine in a screenshot. An automatic tap could not press Add, because the hero
  picture lay over it.
- **Balance.** The new meter made the boss easy: first tries were 79 percent for JARL and 12 for SPIDER. After tuning, over 300 runs
  each: JARL 57, SPIDER 49, INK 48, COACH 55. Four together 46. Pairs still differ a lot: JARL with COACH 79, SPIDER with INK 19.
  A table of 100 runs once put SPIDER at 33. Over 600 he was at 42. Small samples lie.
- **A test said no.** One balance pass made SPIDER's ball stronger than COACH's cards. The design says cards are the best from afar,
  a test holds it, and the numbers went back.
  The next pass made SPIDER tougher than INK, and another test said no: the roles were agreed long ago.
- **A fresh pair of eyes.** The reviewer found five real bugs that 235 tests had missed. The Big One stood a beaten hero up with no
  health. SPIDER's car dragged a friend across the street, and drove through the sky when he called it from the air. A second
  gamepad swapped two players. An early Special went off twelve seconds later. Each one has a test now, and each test failed first.
- **Speed.** `?crowd` runs at 60 frames a second at 844 by 390, with the processor slowed to 4x and to 6x in Chrome. Worst frame 18.7 ms.
  That slows the processor and not the graphics chip, so a real phone still has to say yes.

![Thunderclap](art/gate-2.5/thunderclap.png)
![Kickstart](art/gate-2.5/kickstart.png)
![Full Send](art/gate-2.5/full-send.png)
![Silent But Deadly](art/gate-2.5/silent-but-deadly.png)
![The Big One](art/gate-2.5/the-big-one.png)
![Who is playing](art/gate-2.5/who-is-playing.png)
![Lost gamepad](art/gate-2.5/lost-gamepad.png)

## Gate 2.6: Last Call

- **The giant that is not stretched.** The drawing kit takes numbers, so the thunder god is every pose drawn again with a bigger pen.
  His face is typed pixel by pixel and kept its size. A small face on all that body is funnier than a big one.
- **A ball you could not miss.** The first version came home like a pigeon. Striking it again was free, so it was no trick at all.
  Now it aims at where he was when it turned, and he has to go and meet it.
- **Who does the damage, four robots, 20 fights.** Before: JARL 19, SPIDER 33, INK 29, COACH 19. After: JARL 27, SPIDER 19, INK 26,
  COACH 28. Healing went from 52 to 70 a minute. The first try had COACH at 34, because a card through two enemies counts twice.

![Shotgun](art/gate-2.6/shotgun.png)
![Thunder god](art/gate-2.6/thunder-god.png)
![Card flight](art/gate-2.6/card-flight.png)

### Eight scenes, and what I changed after playing them

Robots prove a scene can be finished. They say nothing about fun, so every idea below changed after somebody pressed real keys.

- **The kitchen was over in 23 seconds.** You could hop over the fridge and never touch a pot. Now the pots hang where you swing, the door
  is too tall to hop, and socks pour out of the dish washer behind you while you push.
- **The fire escape was 12 seconds of holding up.** Twice as many floors, a stretch with nothing but laundry lines to bounce on, and a
  Stink that follows whoever is last. It takes its time when it is close and hurries when it is far, so it is nearly always in the picture.
- **The rooftops ended the moment you found the door.** Now the door rolls up only while somebody stands on the plates.
- **The Old Cheese could be beaten by standing next to him.** Four robots cleared the hill in six seconds and the fondue in six. Now he laughs about
  hits at the top of the hill, only strings really hurt him in the pot, and only a Special ends it.
- **The halves were a chore alone.** Three trips up and down were one too many. Alone it takes two, a pair three, a full crew four.
- **Everybody on one spot.** Four robots liked the same place and turned into one blob of beard and glasses. Whoever sits further down
  the row now steps aside, and no robot jumps off the truck after a scooter.

A trap worth remembering: a robot held Special down from a moment when it could not fire, so the press never counted, and JARL stood in front
of a beaten cheese until the clock ran out. Robots now tap, like people.

**What the reviewer caught.** My robot runs always played as four people. Nobody will play like that. With one person and three robot friends,
who are not allowed the last hit, the fondue was lost nearly every time: the cheese had four people's worth of health and only one person could cut
strings. Now robots cut strings too, and a robot counts as half a friend when health is worked out. The journey tool plays that crew as well.
It also found that Escape closed the rating card and left everybody standing there, that JARL was two pixels too tall for the road signs, and
that a robot could wait on the rooftops for ever while you lay on the ground.

| Eight runs each, minutes   | JARL | SPIDER | INK | COACH |
| -------------------------- | ---- | ------ | --- | ----- |
| Alone                      | 5.4  | 5.4    | 5.2 | 5.2   |
| With three robot friends   | 5.6  | 5.1    | 5.1 | 5.1   |
| All four as people         | 5.3  |        |     |       |
| Share of the crew's damage | 29%  | 22%    | 19% | 31%   |

![The fire escape](art/gate-2.6/scene-3-one.png)
![The rooftops with four](art/gate-2.6/scene-4-four.png)
![Fondue with four](art/gate-2.6/scene-82-four.png)

## Gate 2.6, second pass: it was too easy

The owner played it and said so. So the first thing to change was not an enemy, it was what a hit means.

**Lives you can see.** Lives are ramen bowls, big, at the top. Losing one breaks it in the middle of the screen. Forty swirls fill the empty one in
five steps: noodles, broth, egg, greens, steam. At zero there is now a real game over, with a joke about whatever got you.

![Bowls, and one of them breaking](art/gate-2.6b/bowls.png)

**A robot that changed its mind in the air.** With the Stink no longer throwing people back up, robots fell off the fire escape 22 times a run. It looked
like the laundry lines were too weak. Four bounce strengths later nothing had changed. The robots picked the next landing the moment their feet
passed the last one, and steered off the edge they were about to stand on. Now the last thing you stood on decides what comes next. 22 became 2.

**Drawing faster.** Rebuilding every sprite took 30 seconds in one process. Now each group has its own, and one group alone takes less than half a second.

**The Sky Hammer.** Smash in the air: JARL hangs for a beat, then drops. A wave of broken road runs both ways, and it is longer and stronger the further
he fell. The price is a quarter second with the hammer stuck in the floor.

![The Sky Hammer as thunder god](art/gate-2.6b/sky-hammer.png)

**One ball.** SPIDER's ball used to vanish when he jumped and was there twice when he stopped, because some drawings had a ball in them and the game drew
another. Now no drawing has one. Each says where the ball belongs, the game draws the one real ball there, and a test counts it through a minute of
mashing every button. It is always exactly one. Without it he stands with a hand over his eyes, tapping a toe.

![Every move, and the ball in it](art/gate-2.6b/one-ball.png)

**Eight kinds of trouble.** Each new enemy asks one question. The Stink Bug draws a line where he will shoot. The raccoon's egg has a ring where it lands,
and you can hit it back at him. The Lid Rat stops everything from the front until somebody goes over, around, or through. The Little Duster dies if you land
on it. A single shot goes straight through the flies. The Bean Can never breaks: you kick it, and it is somebody else's problem.
All of them are in the training room, on buttons and on the keys 1 to 8.

![The new enemies](art/gate-2.6b/enemies.png)

**Late Night grew upward.** Two porches with a floor above, a van, a lamp post. Lids rattle and eyes look out before anybody comes. I played it with real keys and
found two things no test had: a bean can that stayed on a roof forever because I stood right under it, and four helicopters parked on one spot out of reach.
Now everybody jumps down after you, and helicopters keep their distance from each other.

![Late Night](art/gate-2.6b/night.png)

**Dinner goes wrong for real.** The lamps fail, a green wall comes down through the roof, the windows go, and for one second it has a face. My first version
had its arms on upside down and looked like a field of asparagus. Then a table goes over and forty seconds of socks come through the windows.
The kitchen got the same idea: nothing appears from nothing. The vent drips, the sink bubbles, a can on the shelf turns red, and then they come.
It ends with a dishwasher that chokes on its own plates.

![The shop and the kitchen](art/gate-2.6b/shop.png)

**Sixty six floors.** The fire escape is written as a list, floor by floor, and only what is close to the climbers exists at any time.
The first version cost the robots about thirty bowls each. It looked like it was far too hard. It was three mistakes: a robot on a swinging sign never looked up again,
JARL was two pixels too tall to land under a nailed floor, and pressing Down on the roof dropped you through it to your death. The last two would have hit
every player too. With those gone, two wide landings and wider signs brought it to one or two bowls.

I played all three scenes in one go with real keys. The first try stood still in the kitchen for six minutes: the game forgot every held key when a scene
changed, so anyone running through the door stopped dead. That was a bug for every player, and no robot could see it. The clean run took under four minutes,
six bowls and one game over. Four of the six went to the Stink.

Another good one: the game did not start in the browser while every test was green, because two files loaded each other in the wrong order.

![The climb, from the first landing to the wreck](art/gate-2.6b/climb.png)

**The review.** No blockers, seven majors. The best three: the Crop Duster sank through the roof while it was blowing at you, two people on one couch could
climb out of each other's picture, and Late Night had no swirls at all, so the empty bowl was only decoration. All twelve findings are fixed, and most have a test.

## Gate 2.6, the last pass: lives you can count from across the room

Three small bowls and a fourth one filling up needed a sentence to explain them. Now there is one big bowl with one big
number, and the slices of fish cake have a counter of their own. The loss happens in the middle of the screen: the bowl
shakes, breaks, and the number drops. Forty slices jump into the same bowl from both sides, it slams down, and +1 LIFE
is as wide as the kitchen. Food used to turn into fish cakes for anybody who was full, which gave one drawing two
meanings. Now food is health, and a full hero leaves it on the floor for later.

COACH used to fall the moment a thumb let go, and on glass that thumb has four other jobs. Now two taps put him up there
and he stays, hands free, until the ring runs out. SPIDER's ball had gone missing on every menu, because the menus drew
the hero by themselves. There is one function now that knows where the ball is, and a test that looks at every card at
every moment and counts exactly one. Chili Oil wore flames, which is also how somebody on fire looks. Now his hands glow
and his edge is warm. The hands are found by the art tool: they are the skin that is not a face.

## Meet the Stink, and pictures that cannot lie

The gallery needed two moving pictures for each of eleven enemies: what to watch for, and what beats him. Drawing
twenty two loops by hand would have gone wrong the first time a number changed. So each picture is a real, tiny fight:
the same sim, the same drawing code, one hero with a script of button presses, on a small canvas.

A test plays all of them. The warning has to show the warning and the attack, and the answer has to hurt the enemy
without the hero being touched. Seven of the first twenty two failed. Most were bad scripts. It is a good feeling when
the help page has a test that says the help is true.

The Lid Rat was not hard, he was unclear. He now stumbles for 1.6 seconds after a missed shove, turns slower, and after two
clangs an arrow points over his head. The flies became flies: wings, red eyes and a stolen banana peel. A fart makes them
cough and drop.

The Back Room is a tap now, not a doorbell: a picked enemy keeps coming until you switch him off.

## Break me, press me

The owner could not tell which things in a scene mattered. Three rules came out of it. Everything you must break is old boards with
light behind them and nails popping out. Everything you must press is chunky, gold rimmed and moving. Every wall that opens is a
real thing with a picture of what opens it painted on: a bell on the shutter the bell opens, a red button on the one the button
opens, two feet on the one that wants two people.

One line at the top says the job and counts it: RING THE BELLS 1/3. A fat arrow at the edge points at the next one. The Little Duster drops old sneakers now,
and the big one drops garbage. The trees were a joke that needed explaining.

## The Dishwasher fights back

The owner beat it from a shelf, from far away, without moving. So the test came first: put a hero on every spot of the room, floor
and shelves, let him do nothing for thirty seconds, and measure the longest quiet spell. The rule is three seconds.

The new moves are a deep breath that drags the whole room, forks that go wherever somebody is camping, shelves that glow and drop in
turns, and at half health it breaks free and bounces wall to wall. Every one of them has a lazy answer: duck, move, jump, run under
it. Shots from far away do six percent while the door is shut. A pot knocked into the open mouth chokes it at once.

The test found a real bug nobody had seen. A shelf that is gone still held whoever stood on its exact middle, because "no width"
plus five pixels of kindness is ten pixels of floor. The crumbling ledges of the fire escape had the same ghost in them.

## Why it is called The Last Bowl

Two drawn pictures now come before the first fight: one warm window on a cold street with a pot that has simmered for a hundred years,
and the cook who scrapes the bottom, smiles and says "Last bowl." Four pairs of chopsticks come in from four corners, one after the
other, each in its hero's sleeve. That picture explains the crew better than any text did.

From the sniff on, everything happens in the shop. The Stink lifts the bowl off the table and tips it over in front of its own face. The
cook comes up from under the table with a pot lid on her head. One tap or key at any point goes straight to the fight, and nobody has
to sit through dinner twice after losing.

Small things that came with it: an ember under the lives that gets dimmer after every scene, a trail of noodles, the shop's sign
shrinking behind the crew, and a star shaped fort with a lighthouse across the water. The first noodles looked like wrapped candy, so
everybody would have tried to pick them up. Now they are a wet strand on the floor.

## A scene that knows it is over

The owner often could not tell that a scene had ended. Now the last hit runs at a third of the speed with a loud sting. Then it is
quiet, the crew poses, somebody says one line and somebody farts. Everybody walks out through a green door by himself, and the
picture closes to a round hole. The next scene opens with its name in big letters.

Three chapters end on a results screen. The numbers come from a listener that never touches the game, and a test counts the same
fight a second way. The first run was 38 percent off: breaking pots counted as damage, and so did lanterns that belong to nobody.
Everybody gets one silly prize, matched greedily, so no two are the same.

Sock Storm is forty five seconds in which nothing can hurt you. Every hit pays a fish cake, and the counter grows until it covers the
moon.

How to Play is twelve little fights that play themselves, with four words each at most. They are the real game, so they can never
show something untrue, and a test checks that each one shows what its words say.

## A robot with ten fingers

Real play means real keys and real touches, so a robot decides and a browser presses. COACH on a phone lost seventy five lives at the
bottom of the fire escape. That was the test tool: it could not lift one finger out of two, so Jump never came up. But watching it
fail showed something true. Whoever climbs badly lost three lives in six seconds, because the landing he came back on was barely above
the Stink. Now a lost life buys real air.

## Two seconds, ten pictures

A second model that had never seen the game got ten screenshots. It read the lives right in ten of ten and most of the jobs. What it
got wrong was more useful. It took the green cloud over the far fort for the enemy from the climb, so the cloud is violet now. It could
not tell the dotted fork lines from decoration, so they are fat and red. It read "Smash its plates back" while forks were flying, so
the job line now says what the Dishwasher is doing at that moment. It did not know what a machine was, so a small gold arrow hops over
everything the job line means. And "HEALTH" at low health looked like a warning. A plus sign fixed that.

## What the reviewer broke

The review of Part B found no blockers and three majors. The best one: a Sock Storm teaches everybody to mash, and a mashing thumb
closed the results after half a second. Now a press only counts after a short pause, and ten presses a second leave the numbers
standing. NEW BEST showed up on runs that were no record. And Space on a button you had walked to with the keyboard was eaten by the
game, because Space is also Jump. All three were invisible to robots, who never look at a menu.

## Half a card

COACH holds three cards, and for three gates the third one was half a card. His pose is copied from a smaller canvas into a bigger one,
and the copy was eighteen columns too narrow. Nobody saw it until the owner did. So the art build now measures every drawing. The first
run found more: JARL's giant axe lost its tip, his loose bricks fell out of the picture, a manhole lid was flat on one side, and INK's
dash ran out through the floor of its canvas.

## A hole you can see

"Break the floor" worked and nobody could tell. The boards vanished and the floor behind them was still there, because it was still
there: you flew up through it and stood on nothing. Now it is a hole. The floor in the sim has two new ends, so you fall through the
middle, hang on the splinters and climb out. The moon falls in, the railing is gone, and three fish cakes float where you should go.

## Two villains is one too many

The owner could not follow the story: a green thing chased us up a house, and then we fought a cheese. So the Stink got a body, and the
bowl glows in its belly in every scene. The first film strip showed two of them at once: one flying ahead of the crew between the scenes,
and one already waiting in the next. Now a single curve starts where it was seen last and ends where it will be seen next.

There is no curtain between scenes any more. The last picture is kept, the next one is set up beside it, and the crew runs along in front
of both.

## Nobody was on the truck

For two gates socks were thrown at the noodle truck, and none of them ever arrived. A robot counted: 24 thrown, 0 aboard. Alone nobody
noticed, because a quiet truck still moves. Now a throw starts from where it ends: the landing spot is picked next to the crew, and the
speed follows from that. The test rides the whole convoy and fails when fewer than nine in ten land.

The first version of that test failed for a good reason. Bean Cans explode when somebody throws them, and the catapult counted as
somebody. Three socks were flattened by a girder in the air, which is funny once. The waves now leave room for the concrete.

The truck itself used to be four flat boxes. Now there are a bus, a flatbed and a truck with a neon bowl on its side, drawn in code like
everything else, and three places behind them. One brick gate hides the change: left of it is the city, right of it the tunnel.

## A wrestler with one weakness

The block had three identical boxes to break and then simply stopped. Now the boxes are a pump that stamps, a lung that breathes and a
boiler in red shoes that runs away. When the third one breaks, the lights go out, the shutter at the end of the street goes up, and there is
a gym behind it with the whole neighborhood in the seats.

The Champ was too easy first, and the reason was funny: his dizzy bar was full, but he was in the air, and by the time he landed it had
leaked a little and did not count. Robots needed two minutes. With the bar fixed they needed 19 seconds, because one dizzy spell was enough
to beat him, and nobody ever saw him wink. Now a spell costs him a quarter at most, and he cannot lose before the wink. Matches take 43 to
70 seconds, and the robots get up close to do it.

## One cheese, five shapes

The finale used to be three fights in a row with a cheese in each. Now it is one creature that keeps having worse ideas: it pours itself
into an old wheel, breaks in two, falls into a pot, and then takes the moon. Between the fights nobody can be hurt, because those are the
moments to look at.

The robots found a trap nobody would have forgiven. A smash with enough lift "threw" the wheel, and the wheel had no rule for being
thrown. It stood there with its mouth open, forever, while JARL looked at it. Two runs out of three ended like that. Now it gets up again,
and 32 of 32 runs reach the end.

The first photos of the changes had an empty street in them. The hero was there, but whoever cannot be hurt blinks, and the camera caught
the wrong moments. A hero who flickers in his own ending is not in it, so during changes nobody blinks.

## A pigeon who only wanted to sleep

The rooftops had three bells and a door that nobody remembered. Now there are four, as tall as a hero, and the last one is so loud that the
neon sign at the edge of the roof falls over and turns into the bridge. On the other side lives a pigeon the size of a car, in a night cap.
Ringing the bell next to her head makes her dizzy. She does not explode at the end. She walks to the bell, sits down on it like on an egg and
is asleep before anybody can apologize.

The first robots walked through without losing a life, which is another word for boring. Bigger gangs, a faster bird, and a mean trick when
she is angry: she comes back at the other height. Now it costs about one life alone. The robots also stood in front of a closed shutter and
stared at a rat on the other side, who stared back. Enemies now wait until the door between you is open.

## Four people and one immortal wrestler

A robot crew of four used to lose almost no lives. Bigger groups helped a little, more of them attacking at once helped more, and in the end the
biggest change was the clock: a friend on the floor now has five seconds, not ten. Now the crew loses 6 to 12 lives in a run, 8.3 on average over six.

On the way one robot crew fought the Champ for five minutes. He cannot be finished before he winks, and four people made him dizzy so often that
he never got round to winking. He was immortal because he was losing too fast. Now he may always finish the joke.

COACH was the other surprise. Less damage, shorter cards, shorter flight: nothing made them lose more. The enemies simply had no answer to somebody
who shoots from afar and floats. A sock would only pounce at its own height. Now it jumps.

## Forty five seconds without a single punch

Clear the Air is the first room where the fart is the whole game. Crates and tanks of fresh air hang from balloons in thick Stink, and only gas opens
them. Every pop gives the next boost back, so a good player never lands. The first version of a bursting tank threw green puffs, which looked exactly like
more Stink. Fresh air is made of bubbles now.

## The theft nobody saw

At the very end a model that had never seen the game looked at one picture per scene. It found the villain at once. "What was stolen?" got a guess.
So we watched the opening without touching anything, ten pictures in a row, and there it was: dinner is a move that ends after six seconds, and the
bowl is taken in second eight. The hero stood up, the table vanished, and the bowl flew out of an empty floor. We had looked at that scene many times,
but always with a finger on a button. Now they sit at the table until it goes over, a very big mouth closes around the bowl, and it leaves through
the roof with it.

## The biggest moment was a black screen

A reviewer who had never seen the build found five real problems. The best one: when Blue Moon burst, everything was gone on the next step, and for
half a second there was nothing but black and the words THE BIG ONE. We had looked at that change as a strip, but one frame too late. Now the moon
cracks, it rains cheese, and four friends fall past the roof they stood on, all the way home, with the bowl coming down after them.

The second best: JARL and SPIDER could miss a moon that fills the whole sky, because the thing to hit was a small spot on the right of it.

# Gate 2.7

## A pig, fifteen pixels too high

The Road Hog looked like a sticker. He rides in front of the truck, but his tires touched the picture higher than the truck's own wheels, so the eye
put him behind it and in the air at the same time. He is now 26 pixels lower, every tire on that road stands on a dark spot, and he leaves black
lines when he brakes. The plunger had to be drawn higher, or it would have hit the paint.

The camp had the same kind of bug. It asked the room for a floor, and the room does not know that a truck is a floor. While fixing that a test
found a better one: on a raft in the fondue, holding down to lay a wall dropped JARL straight into the cheese.

## The same lie three times

Nobody knew why a pigeon, a boar and a wrestler wanted to fight us. They are regulars now. Their photos hang in the shop, and before each fight there
are two pictures in a bubble: what this one loves, and what the Stink tells them. It is the same picture every time: four friends with full cheeks
around an empty bowl. The second time you see it you laugh, the third time you are angry. After the fight they see the bowl glow in its belly.

The opening has one window and four seasons in it. COACH leans to one side in spring. By winter it has eyes.

A bug worth remembering: the truck ride never ended, because two scene files read a number from each other while both were still loading. The number
was undefined, and nothing is ever greater than undefined. Timings live in a file without imports now.

### Gate 2.7, step 3: the bikers

A golden horn drops beside the cab, and whoever hits it gets two motorbikes and their own song. SPIDER and INK do not press a button to call a helper, they sit down and steer. That one change made it the best twenty seconds of the stage: jump off the truck, wheelie past the cab, kick a sock on a moped over the railing, ramp back up. INK drags a purple ribbon and has to think backwards, because what is behind him burns. If nobody plays them they come anyway, wave, and ride off.

The robots found four old bugs on the way, all of them real lives that a player would have lost for nothing. SPIDER's red car drove off the end of the truck and put him on the road (8 lives a run, now 1.7). INK's Special danced off the back of the roof. A Special out of the saddle ended on the asphalt. And after the Road Hog the game took the noodle truck for the vehicle before it and drove it backwards out of the picture with everybody on board. Nobody had seen that, because the goodbye used to be shorter than the drive.

### Gate 2.7, step 4: the moon is not a ball

The old moon was a boss with a health bar who happened to be blue. It is gone. The new one is the upper half of the picture. It has four craters that
shoot, and the best thing in the street is an iron wok: stand behind it, put it up, and the laser goes back where it came from.

First measurement, all in plain shapes: robots that turn its weapons around win in three to five minutes. Robots that only hit and shoot never got out of
the first part in twelve. That is the rule of the whole fight in one number.

Two bugs were worth the trip. In the last room the floor tips, and it tipped everybody off the platform that the Champ was about to lift, so nobody
could ever have reached the top string alone. And the entrance looked wrong until the moon came up behind the roofs and just did not stop.

### Gate 2.7, step 5: what a player could never have seen

The moon got its real skin, a face as tall as a room, and a wok that glows after it caught a laser, so the next beam belongs to the bell. Then the
numbers said that a crew of four loses most of its lives on the climb, and the first two guesses (the Stink is too fast, too many crumbs) were wrong.

Printing the second before each fall showed it: every fourth plank turns over after a while, and the fourth hero always arrives when it has just
turned. The rule was right and tested. But nobody had ever drawn it. A plank that had turned over looked exactly like one that had not, and a plank
cut in half by the beam still looked whole. Now they shake, tilt and hang on their end, and they hold longer with friends on them.

The same afternoon: the last fart, four colors, forty eight clouds, was invisible. The gas is only drawn over things that are not people, and a face
as tall as the room counted as people.

Six seeds of a robot run turned out to be the same run six times. They start at different moments now, and the averages mean something.

Lines the moon does not get to say: "I contain multitudes. Mostly cheese." "You call that a laser? Yes. It is mine." "I am waxing. Give me a
moment." "The dog likes me." "One small step for you. One big OW for me." "I have a dark side. It is the back." "Can I at least smell it?"
"I practiced this speech all month." "No refunds." "I was full once. I miss it." "Tides are hard work, you know." "Put me down. Wait." "This is why
nobody visits." With the twenty seven that stayed that makes forty.

### Gate 2.7, step 6: a fifth chair

In the opening something small and green sits outside on the sill and looks in. The ending is the same shop from the inside, and the smallest movement
of the whole game: COACH turns round and there is a chair. Then the regulars squeeze in, the little one takes a bite, is very happy, and farts.
Everybody looks at COACH. No line there, only a lamp.

The hardest part was leaving things out. The usual joke at the end of a scene ("We won. I am still hungry.") came up while the little one still held
its hands over its head and waited to be yelled at. It had to go.

### Gate 2.7, step 7: the pages do not lie

The pages about the bosses do not show a drawing of a fight. They run the real fight, with the real robot, wound forward to a good moment. So they
can never show something that is not true, and a test tells us when a change to a boss makes one of them a lie.

### Gate 2.7: four players with real keys

Robots won the siege every time. Then four heroes played it with real key presses, by a player who is slower and makes mistakes, and after seven
minutes three of the four were still in the siege. They had understood the wok and turned six of ten beams around. But every GAME OVER put all four
guns back. Now two broken guns stay broken, and a gun takes three beams instead of four.

### Gate 2.7: four things a green check did not know

Two people who had never seen the game looked at pictures of it. They knew who took the bowl and why. They did not know where the moon came from:
"arrives from nowhere". They were right, we had only written it down. Now the Stink shoots out of the pot with the bowl, into the small friendly moon
over the shops. It turns green, opens its eyes, turns blue and sinks behind the roofs. Two other people were asked, and told us exactly that.

Then real keys. The game says "clear the mold with gas". JARL, SPIDER and COACH pressed the gas button beside it, spent the whole tank, and nothing
happened, because theirs is a laugh, a car and a camp and not a cloud. Only INK could do it. Robots never noticed: they jump three times, and that
leaves a cloud. Now every one of the four works, and one is enough.

On the climb you could lose two bowls in one second. The Stink waits now until you are back on your feet.

And rebuilding every drawing at once, which nobody had done for a week, showed that two drawings had the same name. The hole in the moon had replaced
the splinters of the broken roof boards.

### Gate 2.7: the review

A reviewer who had not built any of it found no blocker and six majors. The best one: the run across the moon was harder on Mild than on Spicy.
Mild makes everything slower, but the craters came by the clock, so slow meant close together. JARL fell 19 times on Mild and never on Spicy. They
come by the way you have run now, and Mild costs the robots nothing.

The saddest one: whoever was still hammering the buttons when the bowl came down skipped the whole ending in 130 milliseconds. A tap counts now after
a moment of quiet.

And a robot friend could let go of the last fart of the chapter before you did. Not any more.

### Gate 2.7: how it plays with real keys

JARL, INK and COACH played Blue Moon from the first gun to the last fart with real key presses, in six and a half, four and a half and six minutes. The
long part is the last string. The Champ only lifts for three seconds in every nine, and light hitters needed four rides, with a hot pool under them.
It takes half as much now. He also held up his arms with nothing in them while the platform lay on the floor. Now he waves you over.

With that change SPIDER got there too, in six and a half minutes, so all four have won it by keyboard. SPIDER is the hard one: the lightest hits, two game
overs in the siege and one inside. COACH also played the whole stage in one go, from the booth to the last page, in seventeen and a half minutes.

A crew of four got shorter pauses in the siege than one hero alone. That was meant to keep them busy, and it only buried them. Same pauses now: robots
lose 7 lives instead of 10, and the siege is shorter, not longer.

A last viewer who knew nothing got eleven new pictures. "It fills the whole sky, wider than the screen." The bell: "very sure it is usable." The wrestler:
"friend, he lifts them toward the upper clamp." Before, both were a mystery. One line of ours was still bad: "send it back" never said what "it" is. Now it
says the beam goes back.

## Gate 2.8: tie a bow on it

The owner has played Blue Moon to the end. It works. Now it has to be special. He tried to punch the eyes and nothing happened, he thought the mold was an enemy, he did not see where to
go when the sky fell, and every new part began with a snap. All of that is ours to fix, not his to learn.

### Step 1: three heroes

A robot now repeats every small trick of every hero for twenty seconds, on the dummy and on seven bosses. COACH's endless dive was the famous one, and it is gone: half, a quarter, an eighth, until he
lands. The robot also found one nobody had complained about. SPIDER standing nose to nose and tapping Shoot did 1.6 times a fair fight.

SPIDER got the Punt. Hold Shoot, knee, knee, knee, gold, and then a cannon with a tail of fire and a stadium behind it. His fight with the Champ takes 66 seconds by robot. The others take 31, 42 and 88.
INK's full charge used to go "zap". Now it hums, clicks, booms and rolls away between the houses.

### Step 2: the eyes, the beams, the slam, the mold

You can punch the eye now. That sounds small. It changed the whole fight, because the biggest thing in the picture is finally the thing you hit. Shut, red, gold: lids, a wild beam that burns its own
gun, and a dizzy spiral that takes everything you have.

Every hero turns a beam his own way, in his own color. The first pictures were beautiful and you could not see the hero: the ball of light sat right on his face. Now it ends in front of his hands.

The slam used to give less than two seconds and no hint. Now the world goes dark red, a column of gold falls where the hole will be, and an arrow hangs over everybody who is not in it. Then you stand in
a small cave of cheese and look at its belly button.

The mold lost its body. It is a mat of fuzz with spores. Hit it and it shows you a cloud and an arrow. Gas turns it to crumbs.

Putting the lives and the job line under the street solved three complaints at once: nothing covers the eye any more.

A robot without a wok used to stand under the moon and wait for one, for twelve minutes. Now it uses its hands.

### Step 3: the last stand

The old end gave everybody a full Special and asked for one button. Now it is a real last fight. The Stink's own green arm holds the bowl by the rim, two blue hands come up through the floor, and the
bowl has four staves that fill with the color of whoever is getting ready.

The best part was an accident of good bookkeeping: a signature is only a clock and a few drawings, so somebody who is not in the crew can have one, too. Alone, you land yours, the world stops, and the
other three walk in one after the other. One second each. A quarter of the mask flies off every time, and under it is somebody green who has been crying the whole time.

First version: a clap needed 104 pixels of running in 40 steps. Nobody can do that. Now it is 72 in 54, and the floor shows it. The first version also took 24 seconds, because everybody came in with a
nearly full bar. A robot now needs 38 to 67 seconds, and a person will need a little more.

### Step 4: never a cut

First we measured. A robot played the scene and a small tool wrote down how far every hero moves in one step. In five places he was simply put somewhere else: 87, 270, 326, 415 and once 996 pixels. That
is what a cut is. Now what you stand on takes you there.

A cheese float lifts you out of the fondue. The street breaks under your boots and the piece you stand on goes up. On the last roof you jump, the moon turns over around you, and its ceiling is your
floor. An eye sits on the horizon from your first step on, and grows, and at the end you fall into it. Then three seconds of tunnel, a room full of ropes, and the bowl that drops toward your hands until
a green arm is faster. At the end the bowl breaks open in white light and everybody falls home through a rain of fondue.

The only real trick is boring: the moon is not another place any more. It is 1700 pixels above the street, in the same world, so the camera can follow.

The tool found two things nobody had seen. The far wall of a crater lifted a hero 56 pixels in one step. And a second tool, which compares every picture with the one before, found the big light going
out in a single picture right after the finest moment of the game.

COACH flew over all of it and lost 0.3 lives where the others lose 2 or 3. Now the moon throws a curd at whoever stays up there.

### Step 5: why anybody did it

The old regulars had a thought about food, heard a lie, and joined in. Nobody remembered why. Now each gets three pictures: a flyer with a bowl that smiles too much, the job, and the promise. After the
fight the promise falls apart: a cold chimney over a cold pot, a gold truck that never was, a ladle with a sock in it. Then somebody holds up our tin with the ember, and they have to look at it.

The best two seconds are in the first scene. The Stink comes through the roof, closes its eyes and smells dinner, and for that long it is not a monster. Then it notices four people staring at it. Then
it grabs the bowl.

The first film of the Champ had him standing on his own pot, so nobody could see what he had tasted. He now stays beside it until he has understood it. The old pot between the scenes was a black
screen in two of three tries, because its picture was only fetched when it was needed. It is fetched while you play now.

### Step 6: strangers and thumbs

Two models that had never seen the game looked at pictures of it. They knew where to stand in a slam, that gas clears mold, how a beam goes back, what each regular did and why they changed sides. They
also saw a first aid kit where we saw a tin with the last ember, a pie where we saw a nest, and a bottle where we saw a sock. All of those are drawn again. The Champ now folds his hands and looks at the
floor.

Then the owner played on a phone: the boss health was under the buttons. That was true, and it was worse than that. All our pictures of Blue Moon were taken with a keyboard layout. With thumbs on the
glass the job, the guns and the lives were behind Support, and the top half of the eye was not in the picture at all. Every boss is now filmed with touch controls, on a big and a small phone.

The next note was shorter: the guys are floating. On a phone the picture is raised to make room for thumbs. The heroes were raised and the street was not, because the code that turns the moon over put
the backdrop back every frame. It showed in our own touch pictures too, and nobody had looked at the feet. Now a test looks at them.

Late request, and a good one: INK has a motorbike, so his Special should have one too. Special on the ground is still the wave. Special in the air is Open Road. The bike and the riding pose were
already there from the bridge, so most of the work was timing: a beat in the air to look at it, then down.

The reviewer found that the last stand could lock. Its cause was a robot on the floor at the wrong moment. We fixed that, ran thirty games to be sure, and one still locked. That one was The Big One: four
Specials in a row end in a bang that stops all four, and the fourth had not counted yet. Four real friends would have hit it. The measurement found what the test did not.

The shop changed its name for the last time. For a few days it was the Japanese word for the flower, now it is Dandelion again, in plain letters. Nine letters instead of seven, so three signs had to grow.
Drawing them again also showed that the art build only worked by luck: the ending cut its heroes out of a picture that was still being written.

The owner played again. The pot between the scenes had to go: a nice picture, and a stop in the middle of a run. SPIDER's ball felt slow, and measuring it showed why. It flew to where he had been, missed
him, and rolled the rest. Now it comes after him. And there is a Level Select, because nobody should have to play seven scenes to look at the eighth.

### A menu to look at

The menu had borrowed the street people fight on, so it had porches in the road and a van in front of COACH. Now it has its own: one warm shop, everybody else behind a fence, and the crew eating
outside. The Stink sits behind the roof and enjoys the smell until all four let one go. That is the whole game in ten seconds, without a word. The faces were already there from the first scene.

A notch cut the title off: it left less room, so the two words took two lines. We had measured every phone without a notch.

## Gate 2.9: the music

Six songs came in, made with nothing but maths. Our job was only to put them in the right places. One file looks at the world and says what should play. It never remembers anything, so a restart
and a skip needed no code at all.

The player asks the audio clock and nothing else. We recorded what really comes out of three browsers and laid it over a perfect loop: the largest shift across the seam was 0.008 ms, and a new song
landed on beat 11.0000 of the old one. The files bring a second of music before and after the loop, which is why no browser stumbles over it.

Silence turned out to be the best instrument. The warm song plays on while the wall comes down and a huge face sniffs the soup, and stops dead when the bowl is gone.

The owner found that mashing skipped the moon. After the first time any held fight button jumped over a change, and at the end of a boss fight everybody is holding one. Skip is its own button now. The same turned out to be true for dinner, the poses
after a boss and the walk to the next scene, so now they all share one button and one rule.

The review at the end found what 1,092 green tests did not. Escape closed the opening pictures, and they went on unseen behind the game. One long Enter on the results also skipped the walk after
it. Losing to a boss threw away the song the next try needed. All three sat between two parts that were each fine alone.

Then the owner missed the beeps. Four instruments in 90 lines had more charm than we gave them credit for, so they are back, note for note, as a choice next to the songs.

## 0.7.1: the last button

The game asked for the Special right after everybody had spent it. The button was dark, the words named no button, and it only worked because Smash and Jump did it too. Now the bar fills in one
gulp and the real key is on the screen. The pictures found what the tests could not: our pixel font had no semicolon, so one of the two keyboard layouts got an empty key.

## Gate 3: noodle night, from anywhere

### First, three small things

- "I hit it and nothing happens" had two reasons. The rules gave nothing, and the picture said the opposite: it still flashed and crunched. Now one function looks
  at how much of a hit came through, and the picture, the sound and a small sign all say the same.
- The second half inside the moon was long because of a bug nobody had seen. The Champ's bar lies two pixels above the floor. Whoever stood on the floor between his hands
  was not on it, so it went up right through him, and then he waited for the next ride. Robots stand very still, so they showed it.
- `node tools/alone.mjs <other checkout>` plays 56 solo games in two versions and compares every byte, except how white somebody flashes, which is only a picture.

### The network in a box

- The old snapshot needed up to 3,220 bytes with four robots. Now both sides work out what everything will look like in a moment, and only surprises are sent: 80 to 530 bytes
  on average, never more than 1,076.
- `node tools/party.mjs all 300` plays five minutes with four players in twelve places, 150 ms late each way, 40 ms jitter, 5 percent lost.
  First try: up to nine big corrections a minute. After finer numbers for heroes, more of a head start, and two bugs: 0.26.
- The best bug: every ten seconds everybody fell through the floor of the climb for three steps. A full snapshot goes out every ten seconds, and the platform was what did not fit.
- Dead end: not guessing hits. It sounds safer, but then every hit that lands is a surprise, and there were twice as many jumps.

### Two windows, one street (2026-12-31)

- The first time two real browsers met, the guest stood in an empty street with four heroes at the left edge and then fell over. Every test had passed.
  Tick 0 meant two things: "the very first frame" and "I have nothing yet". In the tests the host never sent frame 0. In a browser he does, because he
  waits for everybody to load. Now "nothing" has its own number, and a waiting host repeats the same frame instead of making a new one with an old number.
- The lobby is the booth from the first scene. Nobody had to draw anything: friends fall onto their cushions, and every nine seconds or so somebody farts.
- With the bad network on both pages a press took 750 ms there and back. It still played. The brief asks for half of that.

### Four browsers on the moon (2026-12-31)

- Chromium, a Chromium phone, Firefox and a WebKit phone played Blue Moon from the siege to the last fart in 3 minutes 45, with bots on the buttons and
  150 ms, 40 ms and 5 percent on three of them. Every one of them showed its own button for the last fart, and the first one who pressed read "1 of 4".
- WebKit looked as if it could not connect at all: inside one page it never finds itself. I had already built a detour for it, and then saw that it
  reaches another browser just fine. The detour is gone again.
- The first numbers from real browsers were awful, up to 18 big corrections in a few minutes. It was the Mac drawing four games without its graphics chip.
  With one guest at a time: 60 frames a second, 333 to 351 ms there and back, no big correction in 20 to 25 seconds, in all three browsers.
- The meeting place takes five seconds to say that nobody is there. Three doors one after the other made that fifteen. Now everybody rings at all of them at once.
- "Are warnings shorter for somebody far away?" had a nice answer and an ugly one. Nice: most are not one step shorter. Ugly: the ones a friend sets off
  are. Online, boss warnings now take a third of a second longer, which covers the worst that was measured.

### The review found the quiet corners

The review played the evening in every wrong order and found one blocker and nine majors. None of them was in the fighting. They were all
in the moments between: a slow answer just before a level starts put a guest so far ahead that he could not move for the whole level. The host
went back to the booth while a friend was loading, and the friend stood in a frozen kitchen. Everybody was ready, the last one left, and
nothing happened. A host woke up after a friend had taken over, and one code meant two tables.

The lesson: a fake network with loss and delay is not enough. It also has to stand still, and for the sure channel too. Ours skipped that, and
that gap hid the blocker. `tools/stuck.mjs` now walks through these corners in real browsers.

## The first live night

Two people played the real thing, and six things were wrong that no robot had ever complained about.

**The boss in the corner.** Every hit freezes a foe for a few steps. Good for one player. With four, somebody always hits, so the boss stood
still for a quarter to 40 percent of the fight and was pushed into the wall on top. Now he can only be stopped now and then, and a crowd makes him jump out.
Four robots, before and after:

| Boss        | Frozen    | Attacks a minute | Seconds  |
| ----------- | --------- | ---------------- | -------- |
| Champ       | 33 to 4 % | 7.5 to 10.9      | 28 to 30 |
| Big Coo     | 40 to 3 % | 9.4 to 21.1      | 18 to 60 |
| Dishwasher  | 28 to 4 % | 13.5 to 13.9     | 13 to 26 |
| Old Cheese  | 25 to 4 % | 12.3 to 15.4     | 45 to 71 |
| Crop Duster | 23 to 4 % | 13.3 to 19.6     | 9 to 14  |
| Road Hog    | 33 to 5 % | 5.0 to 8.9       | 18 to 20 |

The first try made Big Coo win three fights of four. She is allowed to break out, but not to cut a dizzy spell short, and she needs a moment after it.

**The broth.** The first page loaded every picture of every boss, 8 MB, before it showed anything. Now it loads the nine sheets it shows and brings the rest
while you read the menu, and the build packs pictures as lossless WebP (8.6 to 4.1 MB). On a 10 Mbit line with a slow phone: 9.1 to 3.6 seconds.

**COACH could not be picked.** On short phones the arrows of Meet the Crew lay on top of his name. The screenshot had shown it all along.

### The host's battery

A guest who dropped out was a robot after 2.5 seconds. A host who dropped out was a sign that said "Waiting for the host", until somebody found a button.
Now the next friend in line takes over alone. The rule for who is next comes from the seats, so nobody has to ask anybody. Killing browsers in the
middle of a fight: about 10 seconds until it goes on, 16 when the next in line died as well, and the fight is where it was.

## Gate 3.5: The front door

### Square waves have elbows (2027-01-01)

The owner made six arcade songs. They measure as loud as the old ones, about -12 LUFS, and still sounded like they were standing in front of the fight.
Between 1 and 5 kHz, where hits and warnings live, they carry 2.5 to 5 dB more. `node tools/loud.mjs` lets four robots fight and counts how often the
music is louder there than a hit that is playing. Lo-fi: 16 to 36 percent. Arcade at first: up to 42, and 100 in one short boss fight. Each song is
turned down by its own number in `src/audio/vibes.ts`, and now it is 20 to 31. The songs themselves are untouched.

The score used to name songs. Now it names places (home, street, roofs, truck, boss, climb, moon) and a vibe says which song that is. On the title every vibe has the
same song, so choosing one there plays ten seconds of its street. Otherwise nobody would hear that anything happened.

### A clean measurement of the wrong thing (2027-01-01)

`node tools/menus.mjs` opens every menu at twelve sizes in Chromium, Firefox and WebKit, measures buttons, gaps, words and edges, and takes a picture of each. It said Firefox
was perfect. The pictures said otherwise: half a page was missing. The game asks for a full screen on the first tap, Firefox really gave it one, and every
"phone" was as large as the monitor. Now the tool refuses full screen and says so when the page is not the size it asked for. Firefox then had two real faults.

Two more that only showed up when somebody pressed a key or looked at all four heroes: one Enter on the first screen also pressed Play behind it, and
SPIDER had eight small cards on a large screen where everybody else had six, because every hero was measured by his own texts.

### Nobody learns two things at once (2027-01-01)

Learn to play is seventeen small steps in six lessons, as one more scene of the sim. A test plays them with every hero, and a script plays them in a browser with real keys and real
touches: 60 to 70 seconds from the first tap to the first picture of the story, if you never hesitate.
The script got stuck where a person would. "Duck, then smash" against the Stink Bug sounded like one thing and was two: whoever stood up between two shots flew 200 pixels back, three times in a row,
into the corner. Now you duck, and then he is out of shots. The punching bag also moved, because from the shelf next to it you could swing above it forever.

### Something to lose (2027-01-01)

Sock Storm now has health, gongs, red socks that dive, cans and a golden sock that runs to where it is worst. The first version was a walk for JARL (88 percent of solo robots lived) and a wall for SPIDER (3 percent).
The heroes may not change, so the storm has one number per hero for how hard it hits him, found by halving the range six times with 40 games each: 1.72, 0.57, 1.26 and 0.96.
Green light over a pink sky is grey. Blue, violet and orange stay colors.

### Standing still is not a game (2027-01-01)

Rooftop Rush gave seconds for every lantern, so it never felt like a race, and COACH could stand on one roof and throw cards at them. The owner saw both at once. Now the clock only counts
down, a lantern wants a body, roofs fall from under whoever stays, and the third fall ends it. Hanging on the edge was the next hiding place, for a few minutes.

Clear the Air was the other way round: the only fun was in the air, and the gas ran out after a second. Now gas is what you fly on, for about two seconds.
In the first version standing filled it up again at once, and the owner saw that it never really ran out. Now every burst stinker fills the gauge, and a full one is five seconds of endless gas.
Stinkers split like rocks in an old space game, so a good blast makes more trouble before it makes less. My own script with two thumbs got 29,300 with INK and 42,400 with SPIDER.

The arcade cards put words next to a picture in a card that was too narrow for both, and the words ran into the next card. My sweep did not see it, because it measures buttons and not words.

### The last look: what a stranger and a ruler found

The sweep now also puts up what only comes after playing: diploma, belt, results, a score, Call somebody, pause. And a second script opened the waiting room with a friend in it, at
all twelve sizes. That one paid off at once: **on an upright phone the Ready button was outside of the screen**. Nobody had looked, because the room belongs to the online gate. It
stands in rows now. Results and pause were tiny on a large desk, and they grow like the menus.

Five models that had never seen the game got only the title. All five tapped Training to learn, Play Together for a friend and Arcade for a score. All five also said the food words
are charming and explain nothing. They are the owner's, so they stay, and it is a question for him.

One more model read the school from seventeen pictures. It got the lessons, and it stumbled over things I no longer saw: in the first picture there was no hero, because he blinks
when he arrives. The pink cloud was called stink and is perfume. The Stink Bug stood right on top of the cook. "Down" is no button on a phone. Nobody said that gas comes back by
itself. All of it is fixed, and only four words changed for that.

From the first tap through six lessons, dinner and the theft to "Clear the shop", nothing skipped: 88 to 95 seconds with each hero, by real touches and keys. That is a script that
knows the answers. A person will need longer, and there are two and a half minutes left for that.

### The review, and a lesson nobody could finish

The reviewer hit the Stink Bug in the lesson that says "Duck under the shots". The bug died, nobody else came, and the lesson never ended. Every test had passed, because my pupil
does what the board says. A real beginner hits things. The bug takes anything now until somebody ducks, and the test has a pupil who does not listen.

Most of the rest was about the new way to steer menus. Hold right while the last bowl breaks, and the frame walked from Try again to Leave, so Jump threw you out. Level Select moved
the place of the story. Clear the Air between two levels ate the Special. And online, somebody with only a gamepad could not leave the pause card. `tools/steer.mjs` plays all of it again with
real keys and a pretend gamepad. Its first version looked at the wrong name in the storage and said "ok" to everything about saves, which is a good reason to see a check fail once.

The script that plays somebody new is in the repo as well: `tools/firstplay.mjs`, six lessons with every hero on keys, touch and a gamepad.

## Gate 3.6: One more try

The brief is `prompts/gate-3.6.md`. Three arcade games you want to play again, a screen where nothing covers anything, and an ending that says what it means.

### One desk (2027-01-02)

Every piece of the HUD used to know where the others were, roughly. Now each one asks a desk for a place, the important ones first, and nobody gets a place that is taken.
A test has robots play every level, every machine, the school and the practice rooms with one, two and four heroes. After every step it draws four sizes of screen and compares the real
rectangle of every line of words with every other one. The same measurement on the old version found **832 different collisions in 203,532 steps**. Some I had seen and never noticed:
"The Champ" was written on top of "GET CLOSE AND KNOCK HIM DIZZY", the fish cakes on top of the clock, the player numbers on each other, and the number of a topping on the name of the next friend.

`app.ts` was 1,104 lines. A small script took it apart through the syntax tree, so nobody had to retype anything, and the same browser checks passed before and after.

### Always sideways (2027-01-02)

After the first tap everything lies on its side, menus included. Where a phone can be locked it is. Everywhere else the page turns itself by a quarter and the touches turn with it.
Lists scroll fine on a turned page. Sliders do not: Chromium sets a slider's knob by the wrong axis, so nothing moved at all under a thumb. They have their own small drag now.
`tools/phone.mjs` looks at every frame from the first tap to the results in Chromium and WebKit, started upright and started sideways, tilts the phone in between, and fails if the picture turns once.

The first tap is a small sign that hangs where the board will be. To get it to the same height on every screen the real board is there already, only invisible, and the sign lies on top of it.
When it is pressed the board rolls down out of it.

### The owner plays on a phone (2027-01-02)

Three notes at once. The board on the title stood in front of JARL on a real phone, the Play page was five rows with five different widths, and orange meant "chosen", "start" and "the first button" all at once.
Now one color means one thing and every row ends where the row above ends. The title board went from 44 to 31 percent of a phone screen.

The third note was about training: three of JARL's moves were in it, and he has seven of his own. The list had been written by hand. Now a test takes his page in Meet Everybody and asks where the rest is.

### Rooftop Rush is a run now (2027-01-02)

One minute to the right, a hundred lanterns. Before anybody drew a roof, a small program looked for a way through: it tries ten things every five steps, keeps the best two dozen worlds and goes on from there.
With the first layout nobody could finish, the last roof came eight seconds too late. Since then it gets all hundred and the golden one with all four heroes, and the presses it found are a test.
