import { keyParts, type Guide } from '../input/layouts';
import { el } from './dom';

const live = new Set<{ node: HTMLElement; fill: () => void }>();

/** Text that names buttons. It is written again when the player picks up something else. */
export function named(node: HTMLElement, fill: () => void): HTMLElement {
  fill();
  live.add({ node, fill });
  return node;
}

/** Rewrites every button name on screen, and forgets the ones that are gone. */
export function relabel(): void {
  for (const entry of live) {
    if (entry.node.isConnected) entry.fill();
    else live.delete(entry);
  }
}

/** Button names as little keycaps, for whatever the player is holding. */
export function keycaps(guide: Guide, pattern: string): HTMLElement {
  const line = el('p', 'keys');
  return named(line, () =>
    line.replaceChildren(...keyParts(guide, pattern).map((p) => (p.key ? el('kbd', '', p.text) : document.createTextNode(p.text)))),
  );
}
