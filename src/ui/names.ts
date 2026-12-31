import { OPEN_ROAD } from '../sim/openRoad';
import { SWING, type SimEvent } from '../sim/state';

/** What every move is called, by hero number: JARL, SPIDER, INK, COACH. */
interface Names {
  swings: readonly [string, string, string, string, string];
  shots: { straight: string; up: string; low: string };
  support: string;
  emote: string;
  signature: string;
  /** The free air move. */
  air: string;
}

export const NAMES: readonly Names[] = [
  {
    swings: ['Side Swing', 'Upswing', 'Hammer Combo', 'Sky Hammer', 'Low Sweep'],
    shots: { straight: 'Brick Blaster', up: 'High Blast', low: 'Low Blast' },
    support: 'Belly Laugh',
    emote: 'Tiny Viking',
    signature: 'Thunderclap',
    air: 'Hammer Vault',
  },
  {
    swings: ['Slide Tackle', 'Flick Up', 'Volley Combo', 'Heel Drop', 'Toe Poke'],
    shots: { straight: 'His Ball', up: 'High Cross', low: 'Daisy Cutter' },
    support: 'Spider Run',
    emote: 'Keepy Uppies',
    signature: 'Kickstart',
    air: 'Flick Jump',
  },
  {
    swings: ['Spin Kick', 'Back Spin', 'Dance Combo', 'Falling Spin', 'Leg Sweep'],
    shots: { straight: 'Violet Blast', up: 'Sky Blast', low: 'Ground Blast' },
    support: 'Living Ink',
    emote: 'Two Step',
    signature: 'Full Send',
    air: 'Petal Dash',
  },
  {
    swings: ['Gadget Jab', 'Card Slap', 'Gadget Combo', 'Dive Punch', 'Ankle Zap'],
    shots: { straight: 'Card Throw', up: 'High Throw', low: 'Low Throw' },
    support: 'Cozy Camp',
    emote: 'Tea Time',
    signature: 'Silent But Deadly',
    air: 'Card Flight',
  },
];

const FREE_NAMES = ['Hammer Vault', 'Wall Kick', 'Flick Jump', 'Petal Dash', 'Card Flight', 'Double Jump'] as const;
const of = (kind: number): Names => NAMES[kind] ?? (NAMES[0] as Names);

/** The name of the move behind an event, or nothing if it is not a move. */
export function moveName(e: SimEvent, kind: number, aim: 'low' | 'up' | ''): string {
  switch (e.type) {
    case 'swing': return of(kind).swings[e.n - 1] ?? '';
    case 'shoot': return of(kind).shots[aim || 'straight'];
    case 'jump': return 'Jump';
    case 'god': return 'Thunder God';
    case 'strike': return 'Keep It Up';
    case 'bright': return 'Bright Card';
    case 'free': return FREE_NAMES[e.n] ?? '';
    case 'grab': return 'Ledge Grab';
    case 'boost': return 'Gas Boost';
    case 'laugh': return e.n ? '' : 'Belly Laugh';
    case 'camp': return 'Cozy Camp';
    case 'car': return 'Spider Run';
    case 'chai': return 'Chai Thermos';
    case 'ink': return 'Living Ink';
    case 'charged': return 'Full Charge';
    case 'punt': return e.n ? 'Meteor Punt' : 'The Punt';
    case 'sign': return e.n === OPEN_ROAD ? 'Open Road' : of(kind).signature;
    case 'link': return 'Link';
    case 'bigone': return 'The Big One';
    case 'print': return 'Brick Wall';
    case 'whistle': return 'Whistle';
    case 'crouch': return 'Crouch';
    case 'fullrun': return 'Unstoppable';
    case 'nat20': return 'Natural 20';
    case 'emote': return of(kind).emote;
    default: return '';
  }
} // prettier-ignore

/** Things to try, in a good order. The names match `moveName`. */
export function checklist(kind: number): { name: string; keys: string }[] {
  const n = of(kind);
  return [
    { name: n.swings[2], keys: '{smash} x3' },
    { name: n.swings[SWING.air - 1] ?? '', keys: '{jump}, {smash}' },
    { name: n.shots.straight, keys: '{shoot}' },
    // COACH jumps twice like anybody else, and a long press is what makes him fly
    ...(kind === 3 ? [{ name: 'Double Jump', keys: '{jump} x2' }] : []),
    ...(kind === 1 ? [{ name: 'The Punt', keys: 'Hold {shoot}, let go' }] : []),
    ...(kind === 2 ? [{ name: 'Full Charge', keys: 'Hold {shoot}, let go' }] : []),
    { name: n.air, keys: kind === 3 ? 'Hold {jump}' : '{jump}, {jump}' },
    { name: 'Gas Boost', keys: '{jump} x3' },
    kind === 0 ? { name: 'Brick Wall', keys: 'Hold {down}' } : { name: n.shots.low, keys: '{down} + {shoot}' },
    { name: n.support, keys: '{support}' },
    { name: n.signature, keys: '{special}, when full' },
    ...(kind === 2 ? [{ name: 'Open Road', keys: '{jump}, {special}, when full' }] : []),
    { name: n.emote, keys: '{emote}' },
  ];
}
