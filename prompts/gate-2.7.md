# Gate 2.7: Blue Moon, and why any of this happened

New branch `gate-2.7/blue-moon`, new PR. Gate 2.6 is merged as 0.4.0. This file wins over anything older. All rules from 2.6 stay: health bars, lives, red for danger, gold for "hit it now", two seconds to understand, five
beats for every change, no hard cuts.

What the owner said after playing: the Blue Moon fight is awful and has to become the best thing in the game. The bird is good, the Champ is good, but neither has anything to do with the story. And nobody knows why the ramen was
stolen. His line, to be used as it is: **"Noodle Boyz for life."**

---

## 1. Fix these first

- **The Road Hog floats.** He rides in front of the truck, closer to us, but his tires touch the picture about 15 pixels higher than the truck's own wheels. Put him on the road below the truck's wheels, with a contact shadow under
  each tire, turning wheels, a little bounce, dust, and skid marks when he brakes. Check every vehicle on that road the same way, and keep him hittable from the deck.
- **COACH's camp falls through the truck.** `camp()` in `src/sim/supports.ts` looks for the floor with `roomBelow()`, which does not know about vehicles. Use the floor he really stands on, and let the camp ride along when that
  floor moves. Then check everything anybody can place or drop (JARL's wall, INK's scent, food, toppings, fish cakes) on every floor that moves: the truck, the bus, the climb, the fondue.
- **The lives corner covers the boss.** When the moon is on the right, its face is behind the bowl and the number. No boss, warning or attack may ever be hidden by the lives, the health bars or a line of text.

## 2. The bikers

SPIDER and INK on motorbikes, for one glorious part of the truck ride.

- On the bridge a big gold **horn** drops down beside the cab. Hit it, and two bikes roar in from behind with their own music.
- Whoever plays SPIDER or INK jumps on and **rides it themselves** for about twenty seconds, on the road, in front of the truck. SPIDER does wheelies and kicks scooters into the sea. INK drags a purple trail of energy that cuts through
  everything behind him. They can ramp up onto the truck and back.
- If one of them is not in the crew, he comes anyway, as a guest, does his part, waves and rides off. So JARL or COACH alone gets both.
- The horn works once on the bridge and once more against the Road Hog. Nobody on a bike can fall off.

## 3. The story: everybody was only hungry

**Why was the bowl stolen?** Simple, silly, and a little sad:

> The boyz have had noodle night for years. Same booth, same four friends. And every noodle night, somebody farts. It is usually COACH. Those farts had to go somewhere. They drifted out of the window and sat on the sill in the
> cold, night after night, listening to four friends laugh. One day it had eyes. **It never wanted to ruin dinner. It wanted to be invited.** And the last bowl is always shared, but nobody ever shared it with the Stink.

Show it, do not tell it. Where it goes:

- **The opening** gets one new picture before the theft, about five seconds: noodle nights through the seasons in the same window. COACH leans to one side, a small green puff floats out. More puffs. Then two eyes outside the
  glass, looking in. In the shop: "Was that you?" COACH shrugs. **"Usually."**
- **On the way** it keeps looking at the bowl like something it is afraid to lose. It never eats it.
- **The stoop:** the ember is almost out. A quiet minute. COACH: **"Noodle Boyz for life."** Let it land for a full second. Then somebody farts. Then the light in the sky goes blue.
- **The ending** pays it off, see below.

**The bosses are regulars.** Every one of them eats at the Dandelion. Their photos hang on the wall in the first scene, where a careful player sees them. The Stink told each one the same lie: **the boyz ate the last bowl.**

| Who | Why they fight us | Afterwards |
| --- | --- | --- |
| **Big Coo** | She sleeps by the shop's chimney because it has been warm for a hundred years. Tonight it is cold, and here come four loud people ringing bells | She sees the bowl in the Stink's belly fly by, and carries the crew down to the truck |
| **The Road Hog** | It is **his** noodle truck. He delivers for the shop, and he thinks we stole it | He sees who is on his roof, spins out, and salutes |
| **The Champ** | He won the shop's eating contest nine years in a row. He has not eaten since the bowl went missing, and guards the machines because he was promised a bite | He smells the lie, finally showers, and wants a word with the moon |

One short moment before each fight and one after, in pictures, at most five words. They all come back in the finale.

## 4. Blue Moon, from the start

Throw the fight away and keep what is good: the drawing style, the five shapes that lead to it, the climb. Today it is a ball as tall as three heroes that hops around a street. You walk up to it and hit it.

**What it has to feel like:** a terrible blue moon the size of a city has come for dinner. You are four tiny people with gas. It is funny, it never stops talking, and it is smarter than you for four of the five minutes.

Study what makes the great final bosses work, and copy no names, looks, lines, sounds or music from any game or film:

1. **The boss is the place.** You are never standing next to it. You are under it, on it, or in it.
2. **You win with its own weapons.** Hitting it does little. Sending its attacks back does a lot.
3. **Every blow changes it.** Parts break off, the light changes, the voice changes, the music gains a layer.
4. **It talks to you.** Funny first, then nervous, then honest.
5. **It uses everything you learned,** and one new idea: turning its laser around.

### Size

- It fills the **whole upper half of the picture and runs off both sides**. We never see all of it at once after its entrance. Buildings look like toys in front of it. Craters are as big as houses, each one a gun, a nest or an eye.
- Entrance, ten seconds: the street lamps go out one by one. A curve of blue light rises behind the roofs, and keeps rising, and keeps rising. Windows rattle. A single crater opens. It is an eye. It looks for you, and finds you.

### Its weapons

| Weapon | What you see | What you do |
| --- | --- | --- |
| **The Blue Beam** | A crater glows, a thin red line follows you and stops. Then a thick laser cuts across the street, through signs and roofs, and leaves burning blue mold | Get out of the line. Or stand behind the old **iron wok** or a **dinner bell**, turn it, and the beam goes back up |
| **Curds** | A shadow, then blue cheese curds as big as heads, which bounce | Hit them back up into a gun |
| **Mold breath** | Craters puff blue fog that creeps along the ground and eats fish cakes and food | Fight stink with stink: your gas clears it |
| **Sock pods** | Hatches open, pods fall, burst, and socks come out in groups with friends | A chance to fill the Special. A Bean Can among them is a gift |
| **The Slam** | The whole sky comes down. The shadow covers most of the street. One gap stays bright | Get into the bright gap. Afterwards it is stuck for a moment, and you can climb onto its face |

Never more than two at once alone, three with four players. Every one is announced by at least 700 ms, with its own sound, so you can play it with your eyes on your hero.

### Four parts, five to six minutes

1. **The Siege.** The street, under fire. Four guns in its rind. Break each with its own beam, a curd or a bell. Each broken gun tears off a piece of rind, which crashes down and changes the street: a ramp, a roof, a hole. After the
   second gun it starts to slam. After the fourth it has had enough.
2. **It breathes in.** Everything floats up. This is the climb we have, twice as wild: the wreckage turns, beams cut platforms in half, socks float past upside down, the Stink rises below. Big Coo catches one fall for each player.
3. **On the moon.** You land on it. The world is a blue horizon that curves, the city hangs far below, and you jump higher here. Half a minute at full speed over craters, guns and mold, then down through the open eye.
4. **Inside.** A cathedral made of cheese, and all of it is the enemy. The bowl hangs in the middle in a column of gold light, held by **four strings of cheese**. Its real face is on the wall, as tall as the room, and it is talking.
   - Each string needs one thing you know: **turn a beam** into it, **smash** the clamp, **clear the mold** around it with gas, **ride a slam** up to the top one. The room changes after each: floor melts, walls close in, gravity tips.
   - After each string it gets less funny and more upset. With friends, two strings can be done at the same time, and it fights back in two places.
   - The regulars break in, one for each string, to a cheer: the Road Hog through the wall, the Champ holding up the ceiling, Big Coo carrying a wok, the cook with a ladle.
   - The last string: every Special fills. Everybody stands around the bowl. **One last fart, all four together.** Alone, the other three stand there as light. A second of nothing. Then the moon lights up from the inside, and goes.

A checkpoint after every part, and after two strings inside. Losing sends you back at most a minute and a half. It never needs a long health bar: show **four guns**, then **four strings**, as icons that break.

### What it says

Short lines in a wobbly blue voice made of small sounds, about one every fifteen seconds, never over a warning. Write forty, use the best twenty five. The tone:

- "Oh good. You brought yourselves."
- "I am mostly calcium. You are mostly noodles."
- "That was my favorite crater."
- "Please stop turning my laser around. It is rude."
- "I had a very good view of you, you know. From the window."
- "Every Wednesday. Four chairs. I counted."
- "Nobody ever asked if I was hungry."

### The ending

It rains fondue. The sky clears. The bowl comes down slowly, into eight hands. Beside it, on the wet street, sits something small, green and tired, with the same eyes. It looks at the bowl, and gets ready to be yelled at.

Nobody says anything. The cook pours the last spoon of old broth into the pot, and the ember catches. The window glows. Inside: the booth, the bowl in the middle, four pairs of chopsticks. COACH pulls up **a fifth chair**.

All of the regulars squeeze in. **"Noodle Boyz for life."** The little Stink takes its first bite, is very happy, and farts. Everybody looks at COACH.

Then the tease: the little one points its chopsticks out of the window. Across the water, in the old fort, the lighthouse turns on. Something much bigger smells dinner, and it has the broth, the katsu, the egg and the chili paste. **TO BE CONTINUED.**

Update STORY.md. The secret at the very end of the story stays: it now belongs to that bigger, older Stink. Never hint at it anywhere in the game.

## 5. Meet the Stink, complete

Pages for the six that are missing: Porta Potty, Wet Dog, the Road Hog, the Champ, Big Coo and Blue Moon. Same shape as the others: watch for, beat it with, try it. A boss page opens after you have met him.

## Order of work

1. The three fixes. 2. The story: opening, photos, the moments around the bosses, the stoop. 3. The bikers. 4. Blue Moon, **rough and playable first, all four parts with plain shapes.** Push it with a PLAYABLE NOW note, so the owner can
stop you early. 5. Then the real thing: size, art, light, sound, voice, music. 6. The ending. 7. Meet the Stink.

## Done when

- `npm run check` and the build pass, and CI is green on the new PR. Tests for: everything placed on moving floors, the hog's tires below the truck's, bikes with and without SPIDER and INK in the crew, beams that turn, guns and strings
  that break, every checkpoint, and that nothing important is ever behind the lives or the health bars
- **Turning attacks around is the way to win:** a robot that only hits and shoots needs more than twice as long as one that sends them back
- Robots alone lose two to four lives in Blue Moon on Spicy with every hero, a crew of four at least three. It takes five to six minutes
- Sixty pictures a second in the biggest moment with four players, on this Mac, and a quick test with the processor slowed four times
- Real key press play of the whole stage with two heroes, and of Blue Moon with all four. Say what killed you, what was dull, and what made you laugh
- A strip of ten frames for every new change and each weapon, looked at one by one
- Two models that have not seen the project. One looks at a picture per scene and answers: who took the bowl, **why**, and what do the bird, the biker and the wrestler have to do with it. The other gets pictures of Blue Moon only and says
  how big it is and how to hurt it. Fix what they get wrong. Show their answers
- One reviewer run, blockers and majors fixed

Then `DECISION NEEDED`: play steps, honest ratings, what is still not worthy of a final boss, and questions with recommended answers. Do not merge and do not change VERSION.
