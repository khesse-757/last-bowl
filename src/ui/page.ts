import { button, el } from './dom';

export interface PageParts {
  title: string;
  /** The one way back. Escape and B press it as well. */
  back: () => void;
  body: readonly Node[];
  /** Next to the title, on the right. */
  side?: Node;
  /** What starts something. It stays in sight while the rest scrolls. */
  foot?: Node;
  name?: string;
}

/** Every menu has the same bones: the way back, the title, a middle that may scroll, and what starts it. */
export function pageScreen({ title, back, body, side, foot, name = '' }: PageParts): HTMLElement {
  const top = el('header', 'page-top', '', button('Back', back, 'back'), el('h2', '', title), side ?? el('span'));
  const root = el('section', `screen menu ${name}`.trim(), '', top, scrolls(el('div', 'page-body', '', ...body)));
  if (foot) root.append(el('div', 'page-foot', '', foot));
  root.setAttribute('aria-label', title);
  return root;
}

/** A list that may be longer than the screen. While there is more below, an arrow says so. */
export function scrolls(list: HTMLElement): HTMLElement {
  const root = el('div', 'scrolls', '', list, el('i', 'more', 'v'));
  const look = () => {
    root.classList.toggle('below', list.scrollTop + list.clientHeight < list.scrollHeight - 6);
    root.classList.toggle('above', list.scrollTop > 6);
  };
  list.addEventListener('scroll', look, { passive: true });
  const size = new ResizeObserver(look);
  size.observe(list);
  for (const child of list.children) size.observe(child);
  return root;
}
