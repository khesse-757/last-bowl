import { VIBES, type VibeId } from '../audio/vibes';
import { button, el } from './dom';

/** One list of all the music there is. A new vibe shows up here by itself. */
export function vibeList(now: VibeId, pick: (id: VibeId) => void): HTMLElement {
  const list = el('div', 'vibes');
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Vibe');
  const all = VIBES.map((v) => {
    const b = button(v.name, () => {
      pick(v.id);
      for (const o of all) o.setAttribute('aria-pressed', String(o === b));
    });
    b.append(el('small', '', v.words));
    b.setAttribute('aria-pressed', String(v.id === now));
    return b;
  });
  list.append(...all);
  return list;
}

/** The same list over whatever is up, from holding the speaker. Done, Escape or a tap next to it closes it. */
export function vibeCard(now: VibeId, pick: (id: VibeId) => void, closed: () => void): HTMLElement {
  const close = () => {
    removeEventListener('keydown', key, { capture: true });
    veil.remove();
    closed();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    close();
  };
  addEventListener('keydown', key, { capture: true });
  const top = el('div', 'vibe-top', '', el('h2', '', 'Vibe'), button('Done', close, 'main'));
  const veil = el('div', 'vibe-veil', '', el('div', 'panel vibe-card', '', top, vibeList(now, pick)));
  // the finger that held the speaker lifts over this card, and that must not close it
  let fresh = false;
  veil.addEventListener('pointerdown', (e) => (fresh = e.target === veil));
  veil.addEventListener('click', (e) => fresh && e.target === veil && close());
  return veil;
}
