import type { Tuning } from '../sim/tuning';
import { HERO } from '../sim/state';
import type { Scene } from './scenes';
import { act, air, beside, blasting, flying, strike } from './scenes';

export interface MoveCard {
  name: string;
  /** Words with button names in braces, such as "{down} + {smash}". */
  keys: string;
  text: string;
  cost: string;
  scene: Scene;
}

export interface Page {
  kind: number;
  name: string;
  title: string;
  line: string;
  /** Smash, Shoot, Speed, Tough. One to five. */
  roles: readonly [number, number, number, number];
  moves: (t: Tuning) => MoveCard[];
}

export const ROLE_NAMES = ['Smash', 'Shoot', 'Speed', 'Tough'] as const;
const FREE = 'Free';
const card = (name: string, keys: string, text: string, cost: string, scene: Scene): MoveCard => ({ name, keys, text, cost, scene });

/** Moves every hero has. `who` is the sheet name. */
const shared = (t: Tuning, who: string, emote: MoveCard): MoveCard[] => [
  card('Jump', '{jump}', 'Hold it to go higher.', FREE, air(who, 'jump', 13)),
  card('Gas Boost', '{jump} {jump} {jump}', 'A fart throws you up and stings everyone below.', `${t.gas.boostCost} gas`, air(who, 'boost', 18, [{ sheet: 'burst', clips: ['pop'], y: -4, from: 6 }])), // prettier-ignore
  card(
    'Ledge Grab',
    'Fall past a ledge',
    'Grabs the end of a platform and pulls you up.',
    FREE,
    act(who, ['hang', 'hang', 'pull', 'idle']),
  ),
  card(
    'Crouch',
    '{down}',
    'Ducks under perfume, or hold it to drop through a platform.',
    FREE,
    act(who, ['crouch', 'crouched', 'crouched', 'rise']),
  ),
  card('Link', '{special} after a friend', 'Join within two seconds and both of you hit harder.', 'Full Special', { layers: [{ sheet: `${who}sign`, clips: ['sign'], x: -20 }, { sheet: `${who === 'coach' ? 'jarl' : 'coach'}sign`, clips: ['sign'], x: 26, face: -1, from: 20 }] }), // prettier-ignore
  card('The Big One', 'Everyone: {special}', 'When the whole crew links up, nothing on the street stays standing.', 'Full Special', act(`${who}sign`, ['wait', 'wait', 'wait', 'wait', 'wait', 'wait'], [{ sheet: 'burst', clips: ['bang'], y: -24, from: 60 }])), // prettier-ignore
  emote,
  card('Ramen for Everyone', 'Everyone: {emote}', 'Emote close together and you all sit down to eat.', FREE, {
    layers: [{ sheet: who, clips: ['eat', 'eat'], x: -4 }, { sheet: who === 'coach' ? 'jarl' : 'coach', clips: ['eat', 'eat'], x: 32, face: -1, stay: true }, { sheet: 'table', clips: ['seats2'], x: 14, stay: true }],
  }), // prettier-ignore
];

const jarl = (t: Tuning): MoveCard[] => [
  card('Thunderclap', '{special}', 'He calls the bolt into his axe and brings it down in one line, the way he faces.', 'Full Special', {
    layers: [
      { sheet: 'split', clips: ['split'], x: 44, from: 96 },
      { sheet: 'jarlsign', clips: ['sign'], x: -30 },
    ],
    pan: [
      [0, 0],
      [8, 26],
      [66, 26],
      [70, 6],
      [77, 6],
      [80, 40],
      [92, 40],
      [97, 0],
      [400, 0],
    ],
  }),
  card('Thunder God', 'After {special}', 'For six seconds he is a third taller, his hammer cracks lightning, and nothing stops him.', 'Full Special', act('jarlgod', ['idle', 'hammer1', 'hammer2', 'hammer3'])), // prettier-ignore
  card('Hammer Vault', '{jump}, then {jump} again', 'Strikes down so hard that the shock throws him up.', FREE, air('jarl', 'free', 10, [{ sheet: 'shock', clips: ['shock'], y: 0, from: 12 }])), // prettier-ignore
  card(
    'Hammer Combo',
    '{smash} {smash} {smash}',
    'Three swings, and the third one launches them.',
    FREE,
    act('jarl', ['hammer1', 'hammer2', 'hammer3']),
  ),
  card('Sky Hammer', '{smash} in the air', 'Brings the hammer down on whoever is below.', FREE, air('jarl', 'hammerair', 8)),
  card('Low Sweep', '{down} + {smash}', 'Hits hard while perfume passes overhead.', FREE, act('jarl', ['crouch', 'crouchhit', 'rise'])),
  card(
    'Brick Blaster',
    '{shoot}',
    'Two booming shots that throw whoever is close, then he snaps in new bricks.',
    FREE,
    act('jarl', ['shoot', 'shoot'], [{ sheet: 'burst', clips: ['bang'], x: 34, y: -22, from: 2 }, ...flying('brick0', 5)]),
  ),
  card(
    'Quick Reload',
    '{smash} after {shoot}',
    'Every swing of the hammer snaps one brick back in.',
    FREE,
    act('jarl', ['shoot', 'hammer1', 'shoot']),
  ),
  card('High Blast', '{shoot} + {up}', 'Bricks for whatever is above you.', FREE, act('jarl', ['shootup', 'shootup'])),
  card(
    'Low Blast',
    '{down} + {shoot}',
    'The same blast, under the perfume.',
    FREE,
    act('jarl', ['crouchshoot', 'crouchshoot'], flying('brick2', 3.4, -13)),
  ),
  card('Belly Laugh', '{support}', 'Knocks everyone back and shields friends in earshot.', `${t.gas.supportCost} gas`, act('jarl', ['support'], [{ sheet: 'ha', clips: ['ha'], x: 34, y: -44, from: 20 }])), // prettier-ignore
  card(
    'Brick Wall',
    'Hold {down}',
    'Stops perfume and rolling cheese until it cracks and falls.',
    FREE,
    act('jarl', ['crouch', 'place'], beside('wall', ['print', 'loop', 'loop', 'loop'], 34, 10)),
  ),
  card('Unstoppable', 'Always on', 'He picks up speed as he runs, and small hits cannot stop a swing.', FREE, act('jarl', ['run', 'run'])),
  ...shared(
    t,
    'jarl',
    card('Tiny Viking', '{emote}', 'Builds a little brick Viking and is very proud of it.', FREE, act('jarl', ['emote'])),
  ),
];

const spider = (t: Tuning): MoveCard[] => [
  card('Kickstart', '{special}', 'Off a motorbike, over his head, and through everyone.', 'Full Special', { layers: [{ sheet: 'bike', clips: ['loop'], x: -178, vx: 3.2, stay: true }, { sheet: 'spidersign', clips: ['sign'], x: -18 }, { sheet: 'fireball', clips: ['loop', 'loop'], x: -18, y: -132, vx: 7, from: 90 }], pan: [[0, 0], [58, 10], [68, 76], [100, 80], [116, 0], [400, 0]] }),
  card('Flick Jump', '{jump}, then {jump} again', 'Flicks up a ball and stamps on it to go higher.', FREE, air('spider', 'free', 20)),
  card('Wall Kick', '{jump} next to a wall', 'Kicks off walls and brick walls, up to three times.', FREE, air('spider', 'wallkick', 22)),
  card('Volley Combo', '{smash} {smash} {smash}', 'A sliding tackle, a flick up, and a volley that sends them flying.', FREE, act('spider', ['jab1', 'jab2', 'jab3'])),
  card('Heel Drop', '{smash} in the air', 'His heel comes down on whoever is below.', FREE, air('spider', 'jabair', 14)),
  card('Toe Poke', '{down} + {smash}', 'A quick one around the ankles.', FREE, act('spider', ['crouch', 'crouchhit', 'rise'])),
  card('His Ball', '{shoot}', 'He has one ball, and it hits two enemies and curls back to him.', FREE, act('spider', ['shoot', 'idle'], [strike(5, 90)])),
  card('Keep It Up', '{shoot} as it comes back', 'Strike it again in time, up to three times, and each one hits harder.', FREE, act('spider', ['shoot', 'idle', 'shoot', 'idle'], [strike(4, 60), { sheet: 'burst', clips: ['pop'], x: 14, y: -4, from: 110 }, strike(110, 90)])),
  card('The Punt', 'Hold {shoot}, let go', 'He juggles it until it glows, then it flies like a cannonball through small ones and lids, and takes its time to come home.', FREE, act('spider', ['juggle', 'juggle', 'juggle', 'juggle', 'juggle', 'punt', 'idle'], [{ sheet: 'burst', clips: ['bang'], x: 24, y: -24, from: 101 }, strike(101, 190, -24)])),
  card('Meteor Punt', 'Hold {shoot} + {up}, let go', 'Straight up, out of sight, and down on somebody like a meteor.', FREE, act('spider', ['juggle', 'juggle', 'juggle', 'juggle', 'juggle', 'punt', 'waiting', 'idle'], [{ sheet: 'fx', clips: ['ball', 'ball', 'ball'], x: 16, y: -20, from: 101, hop: 190, vx: 0.9 }, { sheet: 'boom', clips: ['bang'], x: 70, y: -8, from: 156 }])),
  card('High Cross', '{shoot} + {up}', 'The same ball for whatever is above you.', FREE, act('spider', ['shootup', 'shootup'])),
  card('Daisy Cutter', '{down} + {shoot}', 'Skims the ground, under the perfume.', FREE, act('spider', ['crouchshoot', 'crouched'], [strike(5, 90, -5)])),
  card('Spider Run', '{support}', 'A red convertible crosses the street, and friends in the way get a ride.', `${t.gas.supportCost} gas`, { layers: [{ sheet: 'spider', clips: ['support', 'sit', 'sit'], x: -10, y: -4 }, { sheet: 'car', clips: ['loop'], x: 0, from: 26, stay: true }] }),
  card('Chai Thermos', 'By itself', 'Now and then he throws warm chai to whoever looks tired.', FREE, act('spider', ['idle'], [{ sheet: 'items', clips: ['food4'], x: 38, stay: true, from: 14 }])),
  ...shared(t, 'spider', card('Keepy Uppies', '{emote}', 'Foot, knee, head, foot, and then he fixes his cuffs.', FREE, act('spider', ['emote']))),
]; // prettier-ignore

const ink = (t: Tuning): MoveCard[] => [
  card('Full Send', '{special}', 'A sprint, a breath, and a wave that clears the lane.', 'Full Special', { layers: [{ sheet: 'inksign', clips: ['sign'], x: -16 }, { sheet: 'wave', clips: ['loop', 'loop'], x: 30, y: 4, vx: 3, from: 66 }] }),
  card('Open Road', '{special} in the air', 'His motorbike catches him, drops like a hammer, and rides through everyone.', 'Full Special', { layers: [{ sheet: 'bikeink', clips: ['up', 'up', 'down', 'go', 'go'], x: 0, hop: 34 }, { sheet: 'ink', clips: ['bike', 'bike', 'bike'], x: -4, y: -17, hop: 34 }] }),
  card('Petal Dash', '{jump}, then {jump} again', 'Hold a direction to dash that way, or none to go straight up.', FREE, act('ink', ['jump', 'dash', 'dash', 'dashrise', 'dashrise', 'jump', 'land'])),
  card('Violet Blast', '{shoot}', 'A quick tap throws a small one that barely stings.', FREE, act('ink', ['shoot', 'shoot'], [blasting(0, 4), blasting(0, 34)])),
  card('Full Charge', 'Hold {shoot}, let go', 'Wait for the glow, and it goes right through two enemies, but he turns slowly while he holds it.', FREE, act('ink', ['hold', 'hold', 'shoot'], [{ sheet: 'blast', clips: ['glow0', 'glow1', 'glow2', 'glow2'], x: 21, y: -22 }, blasting(2, 82)])),
  card('Dance Combo', '{smash} {smash} {smash}', 'Keep the rhythm and the kicks never stop, and each one hits harder.', FREE, act('ink', ['jab1', 'jab2', 'jab3', 'jab1', 'jab2', 'jab3'])),
  card('Falling Spin', '{smash} in the air', 'Spins right through whoever is close.', FREE, air('ink', 'jabair', 14)),
  card('Leg Sweep', '{down} + {smash}', 'One hand down, one leg all the way round.', FREE, act('ink', ['crouch', 'crouchhit', 'rise'])),
  card('Sky Blast', '{shoot} + {up}', 'The same light, thrown at the sky.', FREE, act('ink', ['shootup', 'shootup'])),
  card('Ground Blast', '{down} + {shoot}', 'Goes low, under the perfume.', FREE, act('ink', ['crouchshoot', 'crouchshoot'], [blasting(0, 4, -12), blasting(0, 34, -12)])),
  card('Living Ink', '{support}', 'A crane, a tiger and a storm of petals fight beside him.', `${t.gas.supportCost} gas`, act('ink', ['support', 'idle', 'idle', 'idle'], [{ sheet: 'tiger', clips: ['loop'], x: 46, from: 22, stay: true }, { sheet: 'crane', clips: ['loop'], x: -26, y: -52, from: 22, stay: true }])),
  card('Rush', 'By itself', 'He runs faster while a friend is down.', FREE, act('ink', ['run', 'run', 'run'])),
  ...shared(t, 'ink', card('Two Step', '{emote}', 'He hears music, and now you do too.', FREE, act('ink', ['emote']))),
]; // prettier-ignore

const coach = (t: Tuning): MoveCard[] => [
  card('Silent But Deadly', '{special}', 'One tap on the ground, half a second of nothing, then everything.', 'Full Special', {
    layers: [
      { sheet: 'seal', clips: ['open', 'loop'], y: 3, from: 58 },
      { sheet: 'pillar', clips: ['slim'], x: -44, y: 4, from: 99 },
      { sheet: 'pillar', clips: ['slim'], x: 46, y: 4, from: 99 },
      { sheet: 'coachsign', clips: ['sign'] },
    ],
  }),
  card('Double Jump', '{jump}, then {jump} again', 'One step on a card, and up he goes a second time.', FREE, air('coach', 'free', 14)),
  card('Card Flight', 'Hold {jump}', 'A long press on any jump slides the cards in under him, and he stays up when you let go.', FREE, {
    layers: [{ sheet: 'coach', clips: ['jump', 'fly', 'fly', 'fly', 'fly', 'fly'], y: -20 }],
  }),
  card('Card Rain', '{shoot} while flying', 'Throws cards down at an angle.', FREE, { layers: [{ sheet: 'coach', clips: ['flyshoot', 'flyshoot', 'flyshoot'], y: -24 }, ...flying('card', 3.4, -40)] }), // prettier-ignore
  card(
    'Card Throw',
    '{shoot}',
    'Fast cards that find their target from afar and fly through two enemies.',
    FREE,
    act('coach', ['shoot', 'shoot'], flying('card', 5)),
  ),
  card('Bright Card', 'Every fifth card', 'It glows, and it bursts when it hits.', FREE, act('coach', ['shoot', 'shoot'], [{ sheet: 'fx', clips: ['gold20', 'gold20'], x: 24, y: -24, vx: 3 }, { sheet: 'burst', clips: ['pop'], x: 50, y: -14, from: 14 }])), // prettier-ignore
  card('Natural 20', 'One card in twenty', 'Every card rolls a die, and a 20 hits four times as hard.', FREE, act('coach', ['shoot', 'shoot'], [{ sheet: 'fx', clips: ['gold20'], x: 46, y: -40, from: 12, stay: true }, { sheet: 'burst', clips: ['bang'], x: 46, y: -24, from: 12 }])), // prettier-ignore
  card('High Throw', '{shoot} + {up}', 'Throws at whatever is above you.', FREE, act('coach', ['shootup', 'shootup'])),
  card(
    'Low Throw',
    '{down} + {shoot}',
    'Slides cards under the perfume.',
    FREE,
    act('coach', ['crouchshoot', 'crouchshoot'], flying('card', 5, -13)),
  ),
  card(
    'Gadget Combo',
    '{smash} {smash} {smash}',
    'Light hits that stun, for when they get too close.',
    FREE,
    act('coach', ['jab1', 'jab2', 'jab3']),
  ),
  card(
    'Dive Punch',
    '{smash} in the air, or {down} {down}',
    'Crosses the screen fist first, and a hit bounces him back up with more flight.',
    FREE,
    act('coach', ['jump', 'dive', 'dive', 'jump', 'land']),
  ),
  card('Ankle Zap', '{down} + {smash}', 'A small zap from down low.', FREE, act('coach', ['crouch', 'crouchhit', 'rise'])),
  card('Cozy Camp', '{support}', 'Friends inside heal at once and hit harder, and enemies slow down.', `${t.gas.supportCost} gas`, { layers: [{ sheet: 'ring', clips: ['loop'], x: 6, stay: true, from: 14 }, ...beside('camp', ['loop'], 6, 14, true), { sheet: 'coach', clips: ['support', 'crouch', 'sit', 'sit'], x: -26 }, { sheet: 'fx', clips: ['plus'], x: -8, y: -44, from: 50, stay: true }] }), // prettier-ignore
  card('Whistle', 'By itself', 'Marks the toughest enemy nearby, and everyone hits it harder.', FREE, act('coach', ['idle'], [{ sheet: 'fx', clips: ['note'], x: 14, y: -50, from: 10, stay: true }, { sheet: 'sock', clips: ['idle', 'idle'], x: 48, face: -1, stay: true }, { sheet: 'fx', clips: ['mark'], x: 48, y: -16, from: 20, stay: true }])), // prettier-ignore
  ...shared(
    t,
    'coach',
    card('Tea Time', '{emote}', 'Kneels at a little table and pours tea without spilling.', FREE, act('coach', ['emote'])),
  ),
];

export const PAGES: readonly Page[] = [
  { kind: HERO.jarl, name: 'JARL', title: 'The Wall', line: 'Mighty, loud and unstoppable. Get close and swing.', roles: [5, 2, 2, 5], moves: jarl },
  { kind: HERO.spider, name: 'SPIDER', title: 'The Striker', line: 'One ball, slide tackles and a very good shirt.', roles: [3, 3, 5, 2], moves: spider },
  { kind: HERO.ink, name: 'INK', title: 'The Adventurer', line: 'Charged blasts, dance kicks and tattoos that fight back.', roles: [4, 4, 3, 3], moves: ink },
  { kind: HERO.coach, name: 'COACH', title: 'The Tactician', line: 'Calm, exact and never out of cards. Also, he flies.', roles: [2, 5, 4, 3], moves: coach },
]; // prettier-ignore
