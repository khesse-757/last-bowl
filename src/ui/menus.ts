import { keyText, type Guide } from '../input/layouts';
import { button, el } from './dom';
import { named } from './keycaps';

/** `news` says when somebody's gamepad is gone. */
export function pauseScreen(
  guide: Guide,
  news: () => string,
  resume: () => void,
  how: () => void,
  crew: () => void,
  settings: () => void,
  leave: () => void,
  speaker: HTMLElement,
  call?: () => void,
): HTMLElement {
  const panel = el('div', 'panel', '', el('div', 'paused', '', el('h2', '', 'Paused'), speaker));
  panel.append(
    el(
      'div',
      'row',
      '',
      button('Resume', resume, 'main resume'),
      ...(call ? [button('Call somebody', call)] : []),
      button('How to Play', how),
      button('Meet the Crew', crew),
      button('Settings', settings),
      button('Leave', leave, 'leave'),
    ),
  );
  const hint = el('p');
  panel.append(
    named(hint, () => {
      hint.textContent =
        news() ||
        (guide.device === 'touch'
          ? 'Stick down crouches. Tap your face to emote.'
          : keyText(
              guide,
              '{jump} jump, {smash} smash, {shoot} shoot, {support} support, {special} special, {down} crouch, {emote} emote',
            ));
    }),
  );
  return el('section', 'screen shade', '', panel);
}
