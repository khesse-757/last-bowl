# Gate 3.6: One more try

Branch `gate-3.6/one-more-try`, new PR. Gate 3.5 is merged as 0.8.0. This file wins over anything older. The owner says it feels like studio work now and is almost ready to send out. **This is a refine round.** Nothing here adds a system that is not written down.

Two things matter most: **the three arcade games have to make you say "one more try"**, and **nothing on the screen ever covers anything else**.

Leave alone: Late Night, the lessons, the ramen menu, the songs.

---

## 1. Arcade: one minute, and you can get better at it

Rules for all three machines:

- **Exactly one minute.** The clock never gets anything back.
- **The same minute every time.** Same places, same order, same timing, for each crew size. That is how somebody learns it, and why a perfect run is possible.
- **You see how you did:** "87 of 100", the longest chain, and a strip of the whole minute with a mark wherever you missed one. Then **Again**, big, and you are playing in under a second. Jump or Enter does it too.
- **Somebody to beat.** Each machine has a board with four house scores: **the Cook, the Champ, Big Coo, the Stink.** The next one you have not beaten is always shown while you play, and passing it is a moment. They are bronze, silver, gold and perfect. Your own best is on
  the board too.
- **A trophy** for every machine you beat the Stink on. It stands in the window of the shop on the main screen.
- It has to feel good in the first ten seconds and still be hard after an hour. Somebody new gets 30 to 50 percent, a good player 80, perfect takes real practice.

### Rooftop Rush: get them all

Today it is a room with lanterns that come and go. Make it a **run**, like the truck:

- The picture moves to the right by itself for one minute, a little faster every twenty seconds. Roofs, gaps, signs to swing on, washing lines that bounce, a crane, a balloon.
- **One hundred lanterns in patterns that show you the way:** an arc over a gap, stairs up a wall, a wave along a line, a spiral around a boost, a split where you choose high or low. If you follow the lanterns you make the jump.
- You pop a lantern by touching it. Fists and shots are for the two or three things in your way. Every lantern refills a little gas, so a good run never has to slow down.
- **Falling does not end it.** Big Coo drops you back after two seconds, and the lanterns you flew past are gone. That is the price.
- A chain breaks when you miss one. The sound goes up a note with each, and a full pattern rings a chord.
- **Your ghost:** a faint picture of your best run goes with you.
- At the very end a golden lantern, only there if you have missed fewer than ten.
- The course works with every hero's normal jumps. Each of the four can get all hundred, and a robot that knows the way proves it.

### Clear the Air: fly well

He said: too long, glitchy jumping and farting, no challenge. What I found in `fresh.ts`: every group you clear gives the clock up to ten seconds back, so a round can last for minutes. Jump is both a hop and the fart. Standing only fills gas to 42, which is about a second in the air. Touching a stinker costs
30 gas and throws you around. Nothing about a new group can be learned, because it is random.

- **Two controls, nothing else.** **Hold Jump to fly**, from the ground as well, at once and smoothly, with the stick to steer. Let go and you sink slowly. **Smash is a dash** in the direction of the stick, and a dash through stink bursts it. All other buttons dash as well.
- It has to feel like flying, not like jumping: soft start, a little weight, no sudden stops, no bouncing off the ceiling, no stun. Three seconds of gas, and back to full within half a second on the floor. Write down the numbers, try them with a stick and with keys, and change them until a circle is easy to fly.
- **Six skies, ten seconds each, always the same.** A ring, a wave, a spiral, two that swap places, a wall with one gap, and a last one with everything. A hundred stinkers in all. Each bursts once. Clearing a sky early brings the next one early, with a bonus.
- Every burst gives a little gas and the next note of a tune. **Not landing is the skill:** a whole sky without touching the floor counts double.
- Touching stink without dashing breaks the chain and makes you cough. That is all it does.
- At the end the sky is clean, the stars come out, and you hear how much of it you did.

### Sock Storm: cash in

He said it is only smashing and nothing is earned. What I found: every hit is worth the same, the golden socks come by the clock, and hitting faster is the only way to do better. Turn it into a **bet**:

- Hits fill a **laundry basket** that floats above you. It is not yours yet. Get hit and it spills.
- **Support cashes it in.** It takes half a second, with a big folding sound, and the number flies to your score. You decide when. That is the whole game: one more, or take it?
- **Different moves make it worth more.** The basket has a multiplier from x1 to x10. It goes up when you hit with something you did not use in your last two hits: a smash, a shot, a dive, a hit in the air, your hero's free move, a gas boost into them, a sock knocked into a sock. The same thing again adds
  a sock, but no multiplier. Small pictures of your last three moves show why.
- Socks in the air count double, so launch them and keep them up.
- **Golden socks are earned.** One comes each time you reach x5 and x10. Catch it and for six seconds nothing can spill.
- At most eight enemies alone, and every one readable. The gongs and what they bring stay, always at the same seconds. Health and going down stay.
- Cash in during the last second and it counts triple. Everybody will try. Most will spill it.
- Robots that only smash must score less than a third of robots that mix their moves and cash in.

## 2. Nothing covers anything

- **One desk for the top of the screen.** Today the job line, the clock, boss names, banners, hints, captions, counters and medals each draw themselves. Give them fixed places and one queue: one big text at a time, the more important one first, the others wait or step down a row. It knows the health bars, the lives, the pause button, the phone buttons
  and the notch. In all scenes, all arcade games, training and online.
- **Every word fits its box.** In Free Practice there is too much text for its block: the names of the enemies fill their cards to the edge, and the line under the title touches the shelves. Give cards room for the longest name, shorten words before you shrink letters, and leave at least 6 pixels on each side.
- **Prove it by machine:** a test that puts the real rectangle of every text and panel into a list, on every step while robots play every scene and every arcade game, and in every menu at every size from Gate 3.5. It fails when two overlap or when words leave their box. Show the list of what it found and fixed.

## 3. Phones: always sideways

He does not want to keep turning the phone. He liked that after the first tap everything was sideways and stayed that way.

- **After the first tap the whole game is sideways and stays sideways:** menus, lobby, results, settings, story. Fill and lock the screen where the phone allows it. Where it does not, such as on an iPhone, turn the picture ourselves, also for the menus, and turn the touches with it. Once somebody holds the phone sideways it must never
  flip back.
- The sideways menus get their own good layout and scale on every phone size. It is the main way people see them now.
- Settings get **Menus: Sideways / Turn with the phone**, for those who liked them upright. Upright stays as good as it is.

## 4. The first tap

"Tap to start" floats on the neighbour's house. Give it a place of its own:

- A small wooden sign hangs under the title, exactly where the menu board will be. **TAP TO START**, or CLICK, or PRESS A.
- It glows softly, like the lantern next to it, slowly in and out. With a mouse or a gamepad on it, it lights up, swings a little and the lantern flickers. Pressed, it dips, and the board unrolls from it. The same piece of wood, no cut.
- It sits well at every size, sideways and upright, and never on a face, the shop sign or the moon.

## 5. The rooftops: a small refinement

**The level is good and stays as it is:** the same map, the same four bells in the same places, the same enemies, the same roads, the same bird fight. No new puzzles and no new mechanics. Three things only:

- **You can't just run through.** Today a bell rings with one hit in passing, so somebody can reach the bird in less than twenty seconds. The small gang that already lives at each part has to be beaten before its bell can ring. Until then the bell is dull, and when the last of them falls it lights up gold. No boost, dash or flight gets past a shutter
  that is still down. That is all the gating it needs.
- **The moment before the bridge comes down is earned.** The fourth bell wakes one last short rush from both roads, with the enemies that come out there already. Beat it, the four bells answer each other, and then the sign falls as it does now, with a little more weight: a beat of quiet, a spark, the crash. Ten to fifteen seconds, not a new fight.
- **The boss bell** knocks the bird out of the sky. When it rings, **a ripple of air** spreads out from it: two or three rings that bend the picture a little and blow feathers and dust away. When it reaches her, her wings fold and she drops. Less of it with Flashes set to Less.

## 6. The clock

Much of it exists in `src/game/clock.ts`, but it is switched off in Settings. Make it part of the game:

- **On by default, small, at the top in the middle.** In the story: this level large, the whole story small under it. It goes on from level to level, and when you continue another day.
- **Level Select: only the time of this level,** and your best next to it. A level played by itself never counts for the whole story. That needs no explaining, because the second line is just not there.
- Each level in Level Select shows its best time. Finishing the whole story shows that time big, and the best one stands on Play on the main screen.
- It turns gold while you are ahead of your best. Pictures, pauses and results do not count, as now.

## 7. The stoop: sitting down does something

Crouching on the step only brings a line of text, so it feels broken.

- The step glows, with a small picture of somebody sitting down. Sit, and your hero takes out a bowl. Steam rises, **health fills up, gas fills up, and the Special fills to half**, each with its own sound, in three sips.
- When everybody sits together, the last sip gives the crew **one life**. Alone the others join you as a memory, faintly, and you get it too.
- The lines stay, and "Noodle Boyz for life" comes with the last sip. Going on without sitting is fine.

## 8. Spicy, and the last stand

- **Spicy is the default,** and the level of spice is easy to see when you start the story.
- **The last stand should feel epic, never empty.** The lasers and the drops are good and stay as they are. The owner played it on Mild and it felt like only lasers and bombs. Play it on Spicy first and look: if it feels full there, leave it alone and only bring Mild closer to it. If it still feels empty, fill the gaps with a bit more life around the fight:
  a few more enemies between the attacks, and the room itself reacting. It is about the feeling, not about a number. Do not make it harder, and add no new rules.

## 9. The ending tells it clearly

The pictures are right, the order of the thoughts is not. In `PAYOFF`:

1. The bowl, nearly empty. The ember, nearly out. Everybody holds his breath. **"One drop left."**
2. The drop falls into the old pot. Nothing. Nothing. Then a tiny light. **"One drop is enough."** The window glows, the street lights up, somebody breathes out: **"Whew. Just in time."**
3. The recipe, the fifth chair, **"Noodle Boyz for life."**, the photo, the wall. As they are.
4. The lighthouse goes on across the water. Spoons stop in the air. **"Something bigger smells dinner."** They look at each other. They grin.
5. **The last run:** jackets on, out of the door, the four of them run down the old street toward the light, each in his own way, the little Stink hopping behind. The menu theme plays. **"The adventure continues."**
6. Dark. **"For the boyz."** Then thanks for playing, the time of the whole story, and the main screen with the new photo.

Short lines, one at a time, each long enough to read twice. Skip stays.

## 10. Small things

- Under the big menu words, both: "Starters: learn the moves", "Side dishes: beat a score", "To share: with friends", "Main course: the story".
- No lesson for Support. Six is enough.
- `app.ts` is about 1,100 lines. Split it first, before anything else, with no change anybody can see.

## Order of work

1. Split `app.ts`. 2. The desk at the top, text that fits, and its test. 3. Sideways phones and the first tap. 4. **Rooftop Rush.** 5. **Clear the Air.** 6. **Sock Storm.** 7. The rooftops. 8. Clock, stoop, last stand, spice. 9. The ending. 10. Polish.

Push Rooftop Rush, Clear the Air and Sock Storm **rough first**, one after the other, each with a PLAYABLE NOW note. The owner will play them while you go on, and his notes come first.

## Done when

- `npm run check` and the build pass, CI is green on the new PR
- The overlap test passes for every scene, game and menu at every size, and its findings are shown
- The three machines: each lasts exactly sixty seconds, twice the same minute is the same, a perfect run is possible with every hero and a robot has done one, and a robot that plays badly, normally and well lands below the Cook, near the Champ and above Big Coo
- Clear the Air: a strip of one flown circle with stick and keys, and the numbers you settled on and why
- On the rooftops nobody gets past a bell without beating the gang that guards it, with any hero. Everything else in the level is the same as before
- The last stand, filmed on Mild and on Spicy, next to each other, with a sentence on how each one feels
- Phone runs in Chromium and WebKit, started upright and started sideways, from the first tap to a results screen, without the picture ever turning
- Real key presses and real touches: each machine ten times by you, with the scores in a row. Say honestly if they went up, and what made you want another try
- A model that has not seen the project watches the ending picture by picture and tells it back. It has to get: what was nearly lost, what saved it, and that there is more to come
- One reviewer run, blockers and majors fixed

Then `DECISION NEEDED`: play steps, your scores, honest ratings, and the last things that stand between this and sending it out. Do not merge and do not change VERSION.
