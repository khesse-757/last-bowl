import type { Verdict } from '../net/checkup';
import { button, el } from './dom';

const WORDS: Record<Verdict, readonly [works: boolean, line: string, next: string][]> = {
  anywhere: [
    [true, 'You can play with friends on this Wi-Fi.', ''],
    [true, 'You can play with friends anywhere.', 'If one of them cannot join, he should run this test as well.'],
  ],
  relay: [
    [true, 'You can play with friends on this Wi-Fi.', ''],
    [false, 'This network needs the relay.', 'For friends far away, try another Wi-Fi. Mobile data is often like this.'],
  ],
  wifi: [[true, 'You can play with friends on this Wi-Fi.', '']],
  offline: [[false, 'The meeting place does not answer.', 'Check your internet, then test again.']],
  nothing: [[false, 'This browser does not let devices talk to each other.', 'Try another browser, or switch off what blocks it.']],
};

/** Three plain answers, and what to do next. */
export function connectionScreen(test: () => Promise<Verdict>, back: () => void): HTMLElement {
  const list = el('div', 'verdict');
  const again = button('Test again', () => run(), 'main');
  const run = () => {
    again.disabled = true;
    list.replaceChildren(el('p', '', 'One moment. Knocking on a few doors.'), el('div', 'noodle', '', el('i'), el('i'), el('i')));
    void test()
      .catch((): Verdict => 'offline')
      .then((v) => {
        again.disabled = false;
        list.replaceChildren(
          ...WORDS[v].map(([works, line, next]) =>
            el('div', works ? 'yes' : 'no', '', el('b', '', line), ...(next ? [el('small', '', next)] : [])),
          ),
        );
      });
  };
  run();
  const panel = el('div', 'panel word', '', el('h2', '', 'Test my connection'), list, el('div', 'row', '', again, button('Back', back)));
  return el('section', 'screen shade', '', panel);
}
