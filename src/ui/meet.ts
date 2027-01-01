import { button, el } from './dom';

/** The top of Meet Everybody: the way back and two tabs. In the middle of a run there is only the crew. */
export function meetTop(now: 'crew' | 'stink', back: () => void, other?: () => void): HTMLElement {
  const way = button('Back', back, 'back');
  if (!other) return el('header', 'page-top', '', way, el('h2', '', 'Meet the Crew'), el('span'));
  const tab = (id: 'crew' | 'stink', text: string) => {
    const b = button(text, () => id !== now && other());
    b.setAttribute('aria-pressed', String(id === now));
    return b;
  };
  const tabs = el('nav', 'meet-tabs', '', tab('crew', 'The crew'), tab('stink', 'The Stink'));
  tabs.setAttribute('aria-label', 'Meet Everybody');
  return el('header', 'page-top meet-top', '', way, tabs, el('span'));
}
