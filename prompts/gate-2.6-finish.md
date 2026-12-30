# Gate 2.6, last pass: make it clear, then make it big

The owner played Part A. The street, the waves and the new enemies are much better. Two problems are left. **He often can't tell what a thing is, what it does for him, or that a
scene is over.** And the second half of the stage does not build to anything yet.

Two parts. **Part B makes the game easy to understand. Then stop so he can play. Part C is the rest of the stage and the big ending.** This file replaces Part B of
`gate-2.6-refine.md` and wins over anything older. Health bars, bowls, danger colors, enemy health and difficulty rules from Part A stay.

The test for everything here: **somebody who has never seen the game gets it in two seconds, without reading a sentence.** Think of a coin, a mushroom and a flagpole.

---

# Part B: Make it clear

## B0. First, if it is not done yet

The tuning pass after Part A: enemies arrive in groups of two to four from different doors instead of one at a time in `ambush()`, groups grow with the crew, both small bosses do more
against three or four players, and only one NATURAL 20 shows at a time, fully on screen. If any of it is on this machine but not pushed, finish and push it. If none of it exists, build it.

## B1. Lives and pickups anybody understands

- **Lives:** replace the row of bowls with **one big ramen bowl and a big number: x3.** It shakes and counts down when a bowl is lost, and counts up with a jingle when one is won.
- **Fish cakes:** the white and pink swirls. He did not know what they were. Call them **fish cakes** everywhere. Draw them as a thick slice of fish cake that hops and
  glints, with the pink swirl in the middle. Beside the lives: a fish cake and **23/40**. At forty they all jump into a bowl, it slams down, and **+1 LIFE** fills the screen for a moment.
- **Every pickup says what it gave you**, in one or two big words above the hero: +1 LIFE, HEALTH, BURNING HITS, SHIELD, BIGGER GAS. No sentences.
- One drawing, one meaning. If two pickups look or feel alike, merge them or cut one.
- **How to Play**, a button on the main screen and in Pause. One page of moving pictures, a few words each: health, lives, fish cakes, food, each topping, gas, Special, red means danger, gold stars
  mean hit it now, how to pick up a friend.

## B2. Meet the Stink

A gallery of enemies beside Meet the Crew, with its own button on the main screen. Every enemy and boss gets a looping picture, one funny line, and:

- **Watch for:** the warning, shown moving
- **Beat it with:** the best answer, shown moving, and which heroes are great at it
- **Try it:** opens the Back Room with that enemy

Two of them need work, because he could not work out how to beat them:

- **Lid Rat.** Make the way in clear: a longer stumble after a missed shove, and a slower turn. After two clangs on the lid, a small arrow points over his head. Every hero needs an answer
  among his normal moves.
- **Fruit Fly Cloud.** He took it for floating gas. Redraw it so it is flies at first sight: big wings, big eyes, a loud buzz, carrying a banana peel. Gas makes them cough and drop.
  Every hero has a normal move that works, and an attack that goes through them shows a clear MISS.

## B3. The Back Room

- Pick an enemy and it **keeps coming**, from both sides, until switched off. Pick several to mix them. Buttons for one, two or three at a time, and Clear.
- Today `summon()` sends one and stops everything else. That is what he noticed.

## B4. Heroes

- **COACH floats without holding Jump.** Jump, then Jump again in the air: the cards come in and he **stays up by himself**, so both hands are free to move, shoot and punch. Jump
  again gives a gas push upward. Smash or double Down dives. Landing or running out ends it. The cards flicker clearly before they give out. Holding Jump still works too. Try it on a phone layout.
- **SPIDER's ball is missing in the menus.** The game draws it separately through `ballOn()`, and the menu scenes do not. Use one shared way to draw a hero everywhere: main screen, choosing a hero,
  the galleries, results. Test it.
- **Chili Oil looks like burning alive.** No flames on the hero. Give him glowing hands and a warm outline, and put the fire on his hits and shots. Flames on a body mean only one thing: that body is burning.
- **Main screen:** every 30 to 40 seconds one of the crew does his emote, and now and then all four eat together.

## B5. The look of important things

- **Helicopters stop dropping trees.** Little Dusters drop **old sneakers** with trailing laces and a visible stink. The Crop Duster drops **bulging garbage bags** that burst. Change the names and jokes to match.
- **Things you must break** are one family: cracked planks with nails popping, light shining through the gaps, a slow pulse, dust falling. A covered floor shows bright cracks and an arrow the way you need to go.
- **Things you must press** are one family: chunky, gold rimmed, clearly a bell, a lever or a big red button, bobbing or blinking until used.
- Walls that open are real things: a shutter, a freezer door, a stack of crates. No striped poles.
- **One line at the top says the job**, with a count: RING THE BELLS 1/4. An arrow at the edge of the screen points to the next one when it is out of view.
- After the Crop Duster crashes, the wreck becomes the way out: smoke clears, a big neon arrow lights up, and the crew waves you over.

## B6. The Dishwasher fights back

He could beat it from far away, standing on a shelf. Nobody should be safe in one place for more than three seconds.

- **Deep breath:** pulls the whole room toward its mouth, shelves too. Hold on to something, dash away, or throw a pot in.
- **Cutlery fan:** forks and spoons fly up at anyone on a shelf, with lines that show where.
- **Hot shelves:** steam makes a shelf glow red, then it drops for a while.
- **Spin cycle:** at half health it breaks free and bounces across the room, then sits dizzy with its door open.
- Far shots only tickle it while the door is shut. Up close and plates in the mouth are the way.

## B7. The story, and why it is called The Last Bowl

Fifteen seconds longer, simple, drawn, one tap to skip. Few words, big pictures:

1. Night. The Dandelion, one warm window on a cold street. One pot has been simmering there for **a hundred years**. It has never gone cold.
2. Closing time. The cook scrapes the bottom and smiles. **"Last bowl."** She sets it in the middle of the table. Four friends, four pairs of chopsticks.
3. Somebody sniffs. Everybody looks at everybody. It was not them.
4. The Stink comes through the roof. It takes the last bowl and scatters what was in it. The fire under the old pot sinks to one ember.
5. The cook, from under the table: **"If it goes cold, it's gone for good."** The crew stands up. The table goes over. Fight.

The rule of this world: **the last bowl is always shared.** Every later chapter, and any sequel, can be about another last bowl. Update STORY.md. Never hint at the ending there.

Small beats keep it alive: a trail of noodles to follow, the shop's sign glowing far behind and getting smaller, an old star shaped stone fort with a lighthouse across the water where the Stink gathers, and the
ember by the lives, a little dimmer after every scene. One line between friends, then on. Then somebody farts.

## B8. Endings that feel like endings

- **Every scene ends on purpose:** the last hit in slow motion, a loud sting, a beat of quiet, the crew's pose. Then the crew leaves through a door you can see, and the next scene opens with its name in big letters
  for a second and a half. No hard cuts anywhere.
- **The stage has three chapters:** Dinner Time (booth, kitchen, fire escape), The Getaway (rooftops, truck, machines, stoop), The Big Cheese. A chapter ends with a **results screen**: the crew
  poses, and numbers roll up for each hero: damage, enemies beaten, biggest combo, lives lost, friends helped, farts. Everybody gets one silly award, never an insult.
- Buttons: **Next**, **Play again**, and **Sock Storm.**
- **Sock Storm:** forty five seconds, endless socks from everywhere, nobody can go down, and a giant combo counter that shakes the screen. Every hit pays fish cakes. It ends in one huge explosion of laundry.

## B9. Best waves

Late Night keeps the best wave **overall, for each hero alone, and for crews of two, three and four**, saved on the device. Shown on the main screen, on the end screen, and on the hero
when choosing. NEW BEST gets a moment of its own. An old best wave is kept.

## Part B is done when

- `npm run check` and the build pass, with tests for: the life and fish cake counts, floating without holding, the shared hero drawing with the ball, the Back Room stream, best waves, results that
  match what really happened, and that no spot in the Dishwasher's room is safe for more than three seconds
- A second model that has not seen the project looks at ten screenshots and says what to do, what is dangerous and how many lives are left. Fix whatever it gets wrong. Show its answers
- Real key press play from the main screen through the first results screen, with each hero, and with a phone layout for COACH
- Screenshots looked at: the lives display, How to Play, every Meet the Stink page, breakables, the intro, a results screen, Sock Storm
- One reviewer run, blockers and majors fixed, CI green on PR #5

**Then stop** with `DECISION NEEDED`. Do not merge and do not start Part C.

---

# Part C: The getaway and the big ending

Starts after the owner has played Part B.

## C1. The rooftops

**Ring the four dinner bells.** Huge, golden, counted on screen. High road and low road both matter, and alone you never cover the same ground twice. When all four ring, a billboard falls and becomes the bridge.
Then **Big Coo**, a pigeon the size of a car who is furious about the noise. The bells matter again at the end of the stage.

## C2. The truck becomes the best ride in the game

This is a centerpiece. Two and a half minutes, always moving, dodging and fighting at once.

- **A convoy, not one truck.** The noodle truck, a flatbed of crates, a bus. They pull close and drift apart, and the crew jumps from one to the next. Falling costs a life.
- **Danger you can read.** Every obstacle is announced 1.5 seconds ahead: a big **JUMP** or **DUCK** arrow at the right edge, at the height it will come, plus a horn. The first of each kind gets extra time.
- **Obstacles look like they weigh a ton:** thick concrete, brick arches, iron girders, with dark outlines and hazard paint. They throw sparks and dust, and flatten enemies too.
- **More to fight.** Socks are launched aboard from a catapult car. Little Dusters keep pace overhead. Raccoons lob from the bus roof. Bean Cans roll down the deck. Groups arrive while you jump and duck.
- **Every hero can hit what is behind and below.** Shots gently bend toward the nearest target inside a wide cone ahead, up or down, with a small mark on the target. Weaker for heroes who
  already curve. JARL's bricks and INK's blasts need it most. Use it in the whole game, and put it in Settings: Aim Help on or off.
- SPIDER's motorbike stays. The boss is **The Road Hog**, a boar on a chopper who rams, jousts with a plunger, and throws what he runs over.

## C3. The three machines, then the Champ

Three floors, three stink machines that look and act nothing alike and cannot be missed: one behind lids, one that breathes, one that runs. Add Porta Potty, whose door opens before it fires, and Wet Dog, who
joins you if you crouch beside him.

When the third one dies nothing ends. The lights go out, the floor shakes, and a locker room door opens. **The Champ**, a wrestler the size of a garage who has never once showered after a match. Proud, funny, very good at his job.

- **A close fight.** Shots slide off the sweat and do little. Smashes, grabs, tackles and dives fill a stagger bar. When he staggers, everybody piles on.
- He charges, claps a shockwave, leaps off the ropes and tries to hug you.
- **Then he turns around, winks, and lifts one leg.** Everybody has a second to get out of the way of a wall of gas that fills half the room. Fart back at the right moment and the two clouds meet: he is
  blown over his own ropes.
- He ends as a friend: he shakes hands, takes a shower at last, and shows up in the finale.

## C4. Clear the Air

A short bonus room with no attacks, only farts. Crates to pop, tanks of fresh air to burst, boost to boost without landing for a bigger chain. Forty five seconds and a medal.

## C5. The Old Cheese, in one breath

First fight on flat ground, not on a slope, with quicker, trickier patterns. Every change is a small scene of four to six seconds, drawn and playable where it can be:

- **Rolling to halves:** he hits the wall, a crack runs through his grin, he looks down, and the two halves blame each other.
- **Halves to fondue:** both halves chase the crew and crash into the giant street pot. Silence. A bubble. The ground gets warm.
- **Fondue to the end:** he is beaten. The pot sinks. Everyone cheers. Then the moon goes out.

## C6. The real ending: Blue Moon

The best three minutes in the game. Everything the player has learned, all at once. The Old Cheese has soaked up all the Stink in town and rises over the old street as a **giant, moldy, floating moon of cheese**
with holes for eyes.

1. **He owns the sky.** He throws spinning wheels that bounce along the street, drops onto the roofs, and leaves craters. Enemies climb out of his holes in groups that ask two questions. Roofs, lamp
   posts and the van are the way up to him. Ring a dinner bell and the noise shakes him lower.
2. **He comes down.** He bounces like a wrecking ball, jumps over the crew, throws graters in arcs, and sends rings of cheese to jump over. Friends arrive one by one, to a cheer: the
   cook on the noodle truck, the Champ, the Wet Dog. Each helps once, in a big way.
3. **He breathes in.** The street comes apart. Van, roofs, bells and truck float up toward his mouth, and the crew climbs the pieces while the Stink rises below, as on the fire escape. At the top is his
   rind, cracked and glowing. Every Special fills. **One last fart, all four together,** and alone, faint versions of the crew stand beside you.

It ends in a rain of fondue and a clear sky. The ember in the old pot catches. But the broth is gone, footprints lead toward the water, and a light turns in the lighthouse of the old fort. The crew
looks at each other. **TO BE CONTINUED**, the four seasons in a row, then the results.

Checkpoint at every step. Music, light and crowd noise climb with it. He is defeated by clever play in about three minutes, not by a long health bar.

## Part C is done when

The same proof as Part B for every scene, plus: the whole stage runs twelve to sixteen minutes, robots alone lose six to eleven lives over it on Spicy with every hero, a crew of four loses at least six, every hero
can hit what is behind the truck, no cut between scenes is hard, and every change of phase in the ending has been watched from start to finish. Then `DECISION NEEDED`, with a clear answer to one question: is this ready to merge as 0.4.0?
