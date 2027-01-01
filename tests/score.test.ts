import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loopOf } from '../src/audio/loops';
import { comesNext as next, danger, isTold, PLACES, scoreOf } from '../src/audio/score';
import { SONG_NAMES, SONGS, type SongName } from '../src/audio/songs';
import { songOf, songsOf, VIBES, vibeOf, type Place, type Vibe } from '../src/audio/vibes';
import { spawnFoe } from '../src/sim/enemies';
import { tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { toFight, WRONG } from '../src/sim/scenes/booth';
import { DOWN, KNOWS, STEP } from '../src/sim/scenes/finale';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { BTN } from '../src/sim/input';
import { FOE, PHASE } from '../src/sim/state';
import { world } from './helpers';

const enter = (scene: number, part = 0) => {
  const w = world(FIRST_SCENE + scene - 1, [0, 1]);
  startScene(w, part);
  return w;
};
const LOFI: Vibe = vibeOf('lofi');
const ARCADE: Vibe = vibeOf('arcade');
/** `song` or `song layers`, the way a person would say it. */
const heard = (w: ReturnType<typeof world>, vibe = LOFI): string => {
  const { place, layers, leave } = scoreOf(w);
  const song = songOf(vibe, place);
  return song ? (layers.length > 1 ? `${song} ${layers.join('')}` : song) : `(${leave})`;
};
/** Puts a scene into a part without playing up to it. */
const at = (scene: number, part: number, partT = 0, a = 0) => {
  const w = enter(scene);
  Object.assign(w.run, { part, partT, a });
  return w;
};
const used = new Set<string>();
/** What the owner's table says for Arcade, next to what it says for Lo-fi. */
const inArcade = (song: string, scene: number): string =>
  song
    .replace('stink-street', scene === 4 || scene === 10 ? 'bit-roofs' : 'bit-street')
    .replace('getaway', 'bit-truck')
    .replace('heavy-hitter', 'bit-boss')
    .replace('going-up', 'bit-climb')
    .replace('blue-moon', 'bit-moon');
/** The same question with songs of Lo-fi, which is how this file was written. */
const comesNext = (w: ReturnType<typeof world>, now: SongName | null) =>
  songOf(LOFI, next(w, now && ((Object.keys(LOFI.songs as object) as Place[]).find((p) => songOf(LOFI, p) === now && !(p === 'street' && w.room.scene === 4)) ?? null))); // prettier-ignore

describe('which song plays where', () => {
  it.each<[string, number, number, number, string]>([
    ['the booth, dinner', 1, 0, 0, 'noodle-night'],
    ['the booth, the lights go', 1, 1, 0, 'noodle-night'],
    ['the booth, one step before the theft', 1, 1, WRONG.grabs - 1, 'noodle-night'],
    ['the booth, the theft', 1, 1, WRONG.grabs, '(dead)'],
    ['the booth, the table goes over', 1, 1, WRONG.flip, '(dead)'],
    ['the booth, the fight', 1, 2, 0, 'stink-street'],
    ['the booth, the way out', 1, 3, 0, 'stink-street'],
    ['the kitchen, prep', 2, 0, 0, 'stink-street'],
    ['the kitchen, hot side', 2, 1, 0, 'stink-street'],
    ['the kitchen, before the machine', 2, 2, 0, 'stink-street'],
    ['the rooftops, bells', 4, 0, 0, 'stink-street'],
    ['the rooftops, the sign falls', 4, 1, 0, 'stink-street'],
    ['the rooftops, across', 4, 2, 0, 'stink-street'],
    ['the rooftops, something is up there', 4, 3, 149, 'stink-street'],
    ['Big Coo is here', 4, 3, 150, 'heavy-hitter'],
    ['Big Coo', 4, 4, 0, 'heavy-hitter'],
    ['she sits down', 4, 5, 0, 'stink-street'],
    ['the truck, city', 5, 0, 0, 'getaway'],
    ['the truck, tunnel', 5, 1, 0, 'getaway'],
    ['the truck, bridge, bikers and the Road Hog', 5, 2, 2400, 'getaway'],
    ['the truck stops', 5, 3, 0, 'getaway'],
    ['the machines', 6, 0, 0, 'stink-street'],
    ['the dark street', 6, 1, 0, 'stink-street'],
    ['the Champ', 6, 2, 0, 'heavy-hitter'],
    ['the Champ is a friend', 6, 3, 0, 'stink-street'],
    ['the stoop', 7, 0, 0, 'noodle-night'],
    ['the cheese wakes up', 8, STEP.becomes, 0, 'heavy-hitter'],
    ['the wheel', 8, STEP.wheel, 0, 'heavy-hitter'],
    ['it splits', 8, STEP.splits, 0, 'heavy-hitter'],
    ['the halves', 8, STEP.halves, 0, 'heavy-hitter'],
    ['it melts', 8, STEP.melts, 0, 'heavy-hitter'],
    ['the pot', 8, STEP.pot, 0, 'heavy-hitter'],
    ['it is over', 8, STEP.over, 0, '(beat)'],
    ['the moon arrives', 8, STEP.rises, 0, 'blue-moon 1000'],
    ['the siege', 8, STEP.siege, 0, 'blue-moon 1100'],
    ['the breath', 8, STEP.breath, 0, 'blue-moon 1100'],
    ['the climb', 8, STEP.climb, 0, 'blue-moon 1110'],
    ['the leap', 8, STEP.leap, 0, 'blue-moon 1110'],
    ['the surface', 8, STEP.surface, 0, 'blue-moon 1110'],
    ['the fall', 8, STEP.fall, 0, 'blue-moon 1110'],
    ['inside, no or one string cut', 8, STEP.inside, 0, 'blue-moon 1110'],
    ['inside, two strings cut', 8, STEP.deeper, 0, 'blue-moon 1111'],
    ['the last stand', 8, STEP.stand, 0, 'blue-moon 1111'],
    ['around the last bowl', 8, STEP.last, 0, 'blue-moon 1000'],
    ['the way down', 8, STEP.dinner, 0, '(beat)'],
    ['dinner', 8, STEP.dinner, DOWN.lands, 'noodle-night'],
    ['Sock Storm', 9, 0, 0, 'getaway'],
    ['Sock Storm, the bang', 9, 1, 0, 'getaway'],
    ['Clear the Air', 10, 0, 0, 'stink-street'],
  ])('%s', (_, scene, part, partT, song) => {
    const w = at(scene, part, partT);
    expect(heard(w)).toBe(song);
    used.add(song);
    expect(heard(w, ARCADE)).toBe(inArcade(song, scene));
    used.add(inArcade(song, scene));
    // the other two have no songs, but something for every moment: a loop, or nothing
    for (const id of ['original', 'none']) expect(songOf(vibeOf(id), scoreOf(w).place)).toBeNull();
    expect(loopOf(w).loop).toBeGreaterThan(0);
  });

  it('nobody plays while they breathe in for the last one, and dinner comes in softly', () => {
    expect(heard(at(8, STEP.last, 100, 1))).toBe('(dead)');
    expect(scoreOf(at(8, STEP.dinner, DOWN.lands)).soft).toBe(true);
  });

  it('a boss brings his song, and takes it with him', () => {
    for (const [scene, part, kind, before] of [[2, 2, FOE.washer, 'stink-street'], [3, 3, FOE.crop, 'going-up 10']] as const) {
      const w = at(scene, part);
      expect(heard(w)).toBe(before);
      const f = spawnFoe(w, kind, 300, 200);
      expect(heard(w)).toBe('heavy-hitter');
      expect(heard(w, ARCADE)).toBe('bit-boss');
      f.hp = 0;
      w.foes = w.foes.filter((o) => o !== f);
      expect(heard(w)).toBe(before);
    }
  }); // prettier-ignore

  it('the street, the Back Room and the Rooftop, with a boss on the street', () => {
    expect(heard(world(0))).toBe('noodle-night');
    expect(heard(world(1))).toBe('stink-street');
    expect([0, 1, 2].map((n) => heard(world(n), ARCADE))).toEqual(['noodle-night', 'bit-roofs', 'bit-street']);
    const w = world(2);
    expect(heard(w)).toBe('stink-street');
    for (const kind of [FOE.cheese, FOE.crop, FOE.washer]) {
      w.foes = [];
      spawnFoe(w, kind, 300, 234);
      expect(heard(w)).toBe('heavy-hitter');
    }
  });

  it('the second layer of the climb follows the Stink', () => {
    const w = enter(3);
    const low = Math.max(...w.heroes.filter((h) => h.on).map((h) => h.y));
    const far = [400, 270, 190, 130, 80, 0].map((gap) => ((w.run.a = low + gap), danger(w)));
    expect(far[0]).toBe(0);
    expect(far[1]).toBe(0);
    expect(far[4]).toBe(1);
    expect(far[5]).toBe(1);
    expect([...far].sort((a, b) => a - b)).toEqual(far);
    expect(scoreOf(w).layers[0]).toBe(1);
  });
});

describe('restarts and skips', () => {
  it.each([[1, 2, 'stink-street'], [2, 1, 'stink-street'], [4, 4, 'heavy-hitter'], [5, 2, 'getaway'], [6, 2, 'heavy-hitter'], [8, STEP.halves, 'heavy-hitter'], [8, STEP.siege, 'blue-moon 1100'], [8, STEP.climb, 'blue-moon 1110'], [8, STEP.deeper, 'blue-moon 1111'], [8, STEP.stand, 'blue-moon 1111']] as const)(
    'scene %i, part %i: the tape sags, and the same song goes on after the restart',
    (scene, part, song) => {
      const w = enter(scene, part);
      w.run.mark = part;
      expect(heard(w)).toBe(song);
      Object.assign(w.run, { phase: PHASE.over, t: 0 });
      expect(heard(w)).toBe('(sag)');
      tryAgain(w);
      expect(heard(w)).toBe(song);
    },
  ); // prettier-ignore

  it('a skipped dinner goes straight to the song of the fight', () => {
    const w = enter(1);
    toFight(w);
    expect(heard(w)).toBe('stink-street');
  });

  it('whoever skips the changes of the finale hears the song of the part he lands in', () => {
    const w = enter(8);
    w.run.firsts |= 1 << KNOWS;
    for (let t = 0; t < 40 && w.run.part === STEP.becomes; t++) w.step([t > 26 ? BTN.skip : 0, 0, 0, 0]);
    expect(w.run.part).toBe(STEP.wheel);
    expect(heard(w)).toBe('heavy-hitter');
  });
});

it('the next song is known before it is needed', () => {
  const chain = (scene: number, now: SongName) => comesNext(enter(scene), now);
  expect(chain(1, 'noodle-night')).toBe('stink-street');
  expect(chain(1, 'stink-street')).toBe('stink-street');
  expect(chain(2, 'stink-street')).toBe('heavy-hitter');
  expect(chain(2, 'heavy-hitter')).toBe('going-up');
  expect(chain(3, 'heavy-hitter')).toBe('noodle-night');
  expect(chain(4, 'heavy-hitter')).toBe('getaway');
  expect(chain(5, 'getaway')).toBe('stink-street');
  expect(chain(7, 'noodle-night')).toBe('noodle-night');
  expect(chain(8, 'heavy-hitter')).toBe('blue-moon');
  expect(chain(8, 'blue-moon')).toBe('noodle-night');
  // and in every silence it is the song that ends it
  expect(comesNext(at(1, 1, WRONG.grabs), null)).toBe('stink-street');
  expect(comesNext(at(8, STEP.over), null)).toBe('blue-moon');
  expect(comesNext(at(8, STEP.last, 90, 1), null)).toBe('noodle-night');
  expect(comesNext(at(8, STEP.dinner), null)).toBe('noodle-night');
});

it('every song has its files, whole bars between its loop points, and a place in the game', () => {
  for (const name of SONG_NAMES) {
    const s = SONGS[name];
    expect(s.loopEnd - s.loopStart).toBeCloseTo((s.bars * 4 * 60) / s.bpm, 3);
    expect([...used].some((u) => u.startsWith(name)) || ['going-up', 'bit-climb'].includes(name)).toBe(true);
    expect(VIBES.some((v) => songsOf(v).includes(name))).toBe(true);
    for (const file of s.files) expect(existsSync(`src/assets/music/${file}.mp3`)).toBe(true);
  }
});

it('a vibe with songs has one for every place, with as many layers as the game asks for', () => {
  for (const v of VIBES as readonly Vibe[]) {
    if (!v.songs || v.songs === 'loops') continue;
    for (const [, place] of PLACES) if (place) expect(SONG_NAMES).toContain(songOf(v, place));
    expect(SONGS[v.songs.moon].files).toHaveLength(4);
    expect(SONGS[v.songs.climb].files).toHaveLength(2);
  }
});

it('cutscenes are told without music, except the moon and the last dinner', () => {
  const told = (scene: number, part: number) => isTold(at(scene, part));
  expect([0, 1, 2, 3].map((p) => told(1, p))).toEqual([true, true, false, false]);
  const quiet = Object.values(STEP).filter((p) => told(8, p));
  expect(quiet).toEqual([STEP.becomes, STEP.splits, STEP.melts, STEP.breath]);
  const w = at(2, 0);
  expect(isTold(w)).toBe(false);
  w.run.phase = PHASE.done;
  expect(isTold(w)).toBe(true);
  w.run.phase = PHASE.over;
  expect(isTold(w)).toBe(false);
});

it('the original music has a loop for every place', () => {
  expect(loopOf(null).loop).toBe(1);
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => loopOf(at(n, 0)).loop)).toEqual([1, 2, 3, 4, 5, 6, 7, 7, 9, 4]);
  expect(loopOf(at(4, 4)).loop).toBe(10);
  expect(loopOf(at(8, STEP.pot)).loop).toBe(8);
  expect(loopOf(at(8, STEP.siege)).loop).toBe(11);
});
