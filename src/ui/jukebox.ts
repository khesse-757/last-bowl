import { beatOf } from '../audio/beat';
import { LOOPS } from '../audio/loops';
import { Music } from '../audio/music';
import { PLACES, type Cue } from '../audio/score';
import { SONGS, type SongName } from '../audio/songs';
import { Synth } from '../audio/synth';
import { songOf, songsOf, VIBES, type Place, type Vibe, type VibeId } from '../audio/vibes';
import { button, el } from './dom';

const QUIET: Cue = { place: null, layers: [], leave: 'beat' };

/** `?jukebox`: every vibe side by side, every song and every layer, played the way the game plays them, and where they belong. */
export function jukebox(root: HTMLElement): void {
  const synth = new Synth();
  const music = new Music(synth);
  let cue = QUIET;
  let loop = 1;
  const mute = new Map<SongName, boolean[]>();
  const layersOf = (name: SongName): number[] => SONGS[name].files.map((_, i) => (mute.get(name)?.[i] ? 0 : 1));
  const refresh: (() => void)[] = [];

  for (const type of ['touchend', 'click', 'keydown'] as const) addEventListener(type, () => synth.unlock(), { capture: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? synth.sleep() : synth.wake()));

  const songCard = (vibe: Vibe, name: SongName): HTMLElement => {
    const song = SONGS[name];
    const used = PLACES.filter(([, place]) => songOf(vibe, place) === name);
    const place = used[0]?.[1] as Place;
    const mine = () => music.vibe === vibe.id && songOf(vibe, cue.place) === name;
    const play = button('Play', () => {
      const stop = mine();
      cue = stop ? QUIET : { place, layers: layersOf(name) };
      music.vibe = vibe.id as VibeId;
      music.enough();
    });
    const where = el('span', 'juke-where');
    const layers = song.files.map((_, i) => {
      const b = button(song.files.length > 1 ? `Layer ${i + 1}` : 'One layer', () => {
        const off = mute.get(name) ?? song.files.map(() => false);
        off[i] = !off[i];
        mute.set(name, off);
        if (mine()) cue = { place, layers: layersOf(name) };
      });
      b.disabled = song.files.length < 2;
      return b;
    });
    refresh.push(() => {
      const { player } = music.inside;
      const on = mine() && player?.song === name;
      play.textContent = on ? 'Stop' : mine() ? 'Soon' : 'Play';
      play.setAttribute('aria-pressed', String(on));
      layers.forEach((b, i) => b.setAttribute('aria-pressed', String(!mute.get(name)?.[i])));
      const beat = on ? Math.floor((player?.place ?? 0) / beatOf(song) + 1e-3) : 0;
      where.textContent = on
        ? `Bar ${Math.floor(beat / 4) + 1} of ${song.bars}, beat ${(beat % 4) + 1}`
        : `${song.bpm} beats a minute, ${song.bars} bars`;
    });
    const places = used.map(([text, , how]) => el('li', '', how ? `${text} (${how})` : text));
    return el('section', 'juke-card', '', el('h3', '', name), where, el('div', 'row', '', play, ...layers), el('ul', '', '', ...places));
  };

  const loopCard = (vibe: Vibe): HTMLElement => {
    const all = LOOPS.map((name, i) => {
      const b = button(name, () => {
        const stop = music.inside.loop === i + 1;
        loop = i + 1;
        cue = stop ? QUIET : { place: 'street', layers: [1] };
        music.vibe = vibe.id as VibeId;
        music.enough();
      });
      refresh.push(() => b.setAttribute('aria-pressed', String(music.inside.loop === i + 1)));
      return b;
    });
    return el('section', 'juke-card', '', el('div', 'row', '', ...all));
  };

  const columns = VIBES.map((vibe: Vibe) => {
    const cards = songsOf(vibe).map((name) => songCard(vibe, name));
    if (vibe.songs === 'loops') cards.push(loopCard(vibe));
    return el('section', 'juke-vibe', '', el('h2', '', vibe.name), el('p', '', vibe.words), ...cards);
  });
  const quiet = PLACES.filter((p) => !p[1]).map(([place, , how]) => el('li', '', `${place} (${how})`));

  const volume = el('input');
  Object.assign(volume, { type: 'range', min: '0', max: '1', step: '0.05', value: '0.6' });
  volume.setAttribute('aria-label', 'Music volume');
  volume.addEventListener('input', () => (music.loud = Number(volume.value)));

  const page = el('div', 'juke');
  page.append(
    el('h2', '', 'Jukebox'),
    el('p', '', 'Press Play on another song and it changes on the next beat, the way it does in the game.'),
    el(
      'div',
      'row',
      '',
      // the last bar before the seam, so nobody has to wait a minute for it
      button('Hear the loop', () => music.inside.player?.skipTo(1)),
      button('Stop dead', () => (cue = { ...QUIET, leave: 'dead' })),
      button('Tape stop', () => (cue = { ...QUIET, leave: 'sag' })),
      button('Duck', () => music.duck(0.35, 1.2)),
      volume,
    ),
    el('div', 'juke-vibes', '', ...columns),
    el('section', 'juke-card', '', el('h3', '', 'No music in any vibe'), el('ul', '', '', ...quiet)),
  );
  root.replaceChildren(page);
  Object.assign(window, { juke: { synth, music } });

  const tick = () => {
    music.play(cue, null, { loop, layers: 8 });
    for (const f of refresh) f();
    requestAnimationFrame(tick);
  };
  tick();
}
