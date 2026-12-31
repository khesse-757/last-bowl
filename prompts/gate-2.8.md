# Gate 2.8: tie a bow on it

New branch `gate-2.8/bow`, new PR. Gate 2.7 is merged as 0.5.0. This file wins over anything older. The owner says: it works, it is mainly polish now, make it special. **Keep** the motorcycles, the jump up the wreckage, the jumps over
the craters, the flight with the bird, the Champ's shower, the photos on the wall, and the regulars crashing in to help.

---

## 1. The story: one reason that ties it together

**The Stink wants the secret recipe.**

> The broth at Tanpopo has been going for a hundred years. It is the best smelling thing in the world. The Stink is the smelliest. It has sat outside that window for years, watching four friends laugh over a bowl, and it has worked it
> out: **if it smelled like that, somebody would let it in.** So it steals the last bowl, to copy the recipe.

That keeps everything we have. It still wants to be invited. Now it also has a plan, and everybody has a job in it.

- **Changed by the owner on 2026-12-31: the shop is called Dandelion, not Tanpopo. Read Dandelion wherever this brief says Tanpopo.**
- **The shop is called Tanpopo.** This is the owner's own decision and replaces the old rule in `CLAUDE.md` and `docs/decisions.md` that calls it the Dandelion. Change the rule first, then the name everywhere: the sign in the opening, the shop in the old street (today its sign is six blank squares), the noodle truck, the results, STORY.md. Tanpopo means dandelion, so the flower stays. Our own lettering:
  do not copy the sign or logo of any real place.
- **Help wanted.** The Stink put up flyers: a bowl, a big smile, **ENDLESS RAMEN. ONE SMALL JOB.** We see them on walls, on the truck, in the Champ's locker room. Each regular took a job and was promised something:

| Who | The job | The promise | What makes them turn |
| --- | --- | --- | --- |
| **Big Coo** | The lookout. She sat on the chimney and gave the signal when the last bowl was served | A warm nest forever | The chimney under her is cold. That was the pot |
| **The Road Hog** | The getaway driver | A golden noodle truck | He sees who is on his roof, and that there is no gold truck |
| **The Champ** | The muscle. He guards the machines | All he can eat, and his tenth title | A machine breaks open and shows what is in it: fake broth, made of stink. He tastes it |

- **The three machines finally mean something.** They are the Stink's kitchen. It is trying to cook the broth, and it only knows how to make one smell. Show pots, ladles, a cookbook upside down.
- Each regular gets three small pictures before the fight (the flyer, the job, the promise) and a real moment after it: the lie falls apart, they look at the ember in our tin, and they are ashamed. Two or three seconds more than today, and one line each.
  Nobody only shrugs and joins in.
- **Tension.** In the first scene give the theft time: it leans in, closes its eyes, takes one deep happy sniff, sees the four of them staring, and **grabs the bowl**. A name card: **THE STINK. Smelliest thing alive.** After each scene we see the old pot
  for two seconds, a little darker, a little less steam. By the stoop it is one spark.
- **The photo of the crew on the wall shows only the four of them.** Take the cook out of it (`photos`, picture `p3`). Show more of Big Coo than her hat in hers.
- **The payoff.** The little Stink holds out its stolen notes, ashamed. The cook turns over an old greasy card, the secret recipe. It has three lines: **"1. Never let it go cold. 2. Share the last bowl. 3. Open a window."** Then the fifth chair, as it is.
- **The bow:** somebody takes a picture of everybody at the table, green guest included. It goes into the **empty frame** that has hung on the wall since the first scene. From then on it also hangs in the main screen, for whoever has finished the story.

## 2. Heroes

- **COACH's dive must not go on forever.** In `stepDive()` every hit gives him his air move back, more than a second of flight and a moment nobody can hurt him, so he can stay up and hit the same thing for free. Keep the first dive as strong as it is.
  Every next one before he lands does half of the one before, gives no flight, and leaves him open. On a boss, a dive bounces him away from it. Landing resets it. Then let a robot try to abuse **every** move of every hero for twenty seconds on a
  dummy and on each boss: nobody may do more than one and a half times his normal damage by repeating one thing.
- **INK's charged shot needs a sound worth waiting for.** Today a full charge makes the same small zap as a tap. Give the charge a rising hum, a click when it is full, a **deep boom with a crack on top and a long tail** when it goes, and a heavy hit when it lands.
  A kick backward, a flash, a short shake. Half a charge sits in between.
- **SPIDER's Punt.** Hold Shoot: he flicks the ball up, juggles it on his knee while it starts to glow, and on release punts it **like a cannon**. It goes through small enemies, breaks lids, knocks big ones over, and hold Up for a high one that comes down
  like a meteor. The price: the ball takes longer to come back. It must feel different from INK's shot: a thump, a whistle, a crowd. Add it to Meet the Crew, the hints, the Back Room and the robots. It should also bring his fight with the Champ in line
  with the others, within a quarter of their time.
- A second SPIDER or INK rides along on a bike too.

## 3. Blue Moon

### Hit the eyes

He wanted to punch the eyes, and nothing happened. Now the eyes are the heart of the fight, outside and inside.

- **Shut:** heavy lids. Any hit counts. A few good ones and it pops open, angry.
- **Open and red:** it is aiming. Hit it now and the beam goes wild and burns one of its own guns.
- **Open and gold:** dizzy. Everything you have, right in the pupil.
- After each broken gun it leans down to see you better, so everybody can reach an eye. SPIDER's Punt, INK's full charge and JARL's Sky Hammer are great at it, and COACH can fly to it.

### More ways than a wok and a bell

Keep both as the simple way. Add one for each hero, with good timing, and make it look incredible:

- **JARL** swings his hammer into the beam and bats it back. **INK** meets it with a full charge: two beams push against each other, and mashing Shoot wins. **SPIDER** punts the ball up the beam. **COACH** holds up a card, and the beam splits into three.
- Curds you hit back hurt an open eye most. Plain hits on a gun count for more than they do now.

### The slam and the hole

- He did not see where to go, and there was no time. The first slam gives **three and a half seconds**, later ones never less than two and a half. Today it is under two.
- Everything outside the safe spot goes dark and red. **A wide column of gold light** falls through the hole in the cheese, exactly where it will come down. An arrow over every hero points to it, and a ring on the ground closes with the time that is left.
- When it hits, you are inside a small cave of cheese for a moment, with a good look at the soft side of the moon. Hit it.

### Mold is mold

He thought the blue stuff was an enemy that he could not attack. Draw it as mold: flat, fuzzy, creeping over the floor and up the walls, spores in the air, no round shape that looks like a body. Hitting it does nothing but show a small picture:
**a gas puff and an arrow.** Gas makes it crumble at once with a very good sound. The first patch comes alone, with nothing else going on.

### No more cuts

Today `begin()` clears the room and puts everybody somewhere else in one step. That is the snap he sees. From the first cheese to the last bite the camera never cuts, and players keep moving:

| From | To | What we see |
| --- | --- | --- |
| The pot | Its arrival | The bowl shoots out of the pot, we follow it up to the small moon. It opens an eye. Then it comes closer, and closer, and does not stop |
| The siege | The climb | The street cracks. **The piece you stand on** is the first one to rise, and you climb on from there |
| The climb | The surface | One last huge jump. In the middle of it up becomes down, the picture turns with you, and you land running |
| The surface | Inside | The great eye is on the horizon from the start and grows all the way. That is where we are going. It opens in the ground, you jump in, and fall for three seconds through a tunnel of cheese, steering |
| Inside | The last stand | The last string snaps, the lights die, the bowl falls toward your hands, and **the hand of the Stink catches it** |
| The end | The street | You fall with the rain of fondue and land where it all began |

The same care for wheel, halves and pot. Test it: in the whole scene no hero ever moves further in one step than he can fly, and no two pictures in a row differ by more than a fast moving fight does.

### The last stand

The end has to be earned. Today everybody simply gets a full Special at the last string. Take that away and build this, about a minute and a half:

1. **It is awake.** Both hands, both eyes, the whole room. It holds the bowl over its open mouth. For the first time it is not joking.
2. **Dodge.** Sweeping beams, clapping hands, falling curds, a slam from inside. Everything learned, quick and fair, with a clear rhythm: three attacks, a breath.
3. **Fill up.** Between attacks socks and friends of socks crawl out of the walls, and golden blisters swell on its face. Beating them, bursting blisters and turning its attacks around fills your Special fast. In the middle of the picture hangs
   **a bowl with four parts, one in each hero's color**, that shows who is ready.
4. **NOW.** When you are ready it takes a deep breath to blow everybody out. A ring closes around it, with four rising drum beats. **Use your Special when the ring is gold.** The window is wide, about two seconds, and easy to read. Missing it costs you half of the
   bar and one more round, never the fight.
5. **Everybody lands one.** With friends, each Special breaks a quarter of its mask, and those who are ready within five seconds of each other make a chain that gets louder each time. Robots wait for people, then follow at once.
   **Alone, yours opens the door:** time stands still, and the boyz come in one after another, each with his own signature, one second each. Make this the coolest five seconds in the game.
6. **The last fart, all four together.** As it is, but now everybody has earned it.

A checkpoint right before it. The whole of Blue Moon stays under eight minutes. If it gets longer, shorten the last string.

## 4. Around it

- No eye, warning or attack is ever behind the lives, the pause button or a line of text. In the siege the lives still sit on top of the eye.
- Its spoken lines change with the new story: the recipe, the smell, the window. Nervous when it cannot copy the broth, honest at the end.
- A short page of thanks after TO BE CONTINUED: the four of them walking home along the old street, **"For the boyz."** Handles only.

## Order of work

1. COACH's dive, INK's sound, SPIDER's Punt. 2. The eyes, the beams, the slam, the mold. 3. The last stand, rough and playable. 4. The changes without cuts. 5. The story, the regulars, Tanpopo, the photos, the ending. 6. Polish everything until it is special.

## Done when

- `npm run check` and the build pass, CI is green on the new PR. Tests for: the dive and the search for endless loops, the Punt, every way to send a beam back with every hero, the eyes, the time a slam gives, no jumps between the parts, a Special that has
  to be earned, the last stand alone and with two, three and four, and a robot that never takes the end away from a person
- Robots alone lose two to five lives in Blue Moon on Spicy with every hero, a crew of four at least four
- Real key press play of Blue Moon with all four heroes, and of the whole stage with two of them. Say what killed you, what was dull, and what made you laugh
- A film strip of every change between the parts, at least twelve frames each, looked at one by one
- A model that has not seen the project looks at one picture per scene and says why the Stink took the bowl, what each regular did for it, and why they changed sides. A second one looks at Blue Moon and says where to go in a slam, what to do about mold, how to hurt it,
  and when to use the Special. Fix what they get wrong. Show their answers
- One reviewer run, blockers and majors fixed

Then `DECISION NEEDED`: play steps, honest ratings, and the three things that would still make it more special. Do not merge and do not change VERSION.
