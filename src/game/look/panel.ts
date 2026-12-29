/** The viewer's buttons. Plain DOM, because this page is a tool and not part of the game. */
export interface LookState {
  route: 'a' | 'b' | 'both' | 'crew';
  clip: 'idle' | 'run' | 'swing';
  cloud: '0' | '1' | '2' | '3';
  fog: '0' | '0.3' | '0.5' | '0.75' | '1';
  quality: 'auto' | '0' | '1' | '2';
}

type Choices = { [K in keyof LookState]: [label: string, options: [LookState[K], string][]] };

const CHOICES: Choices = {
  route: [
    'Art',
    [
      ['a', 'A Blender'],
      ['b', 'B Drawn'],
      ['both', 'A + B'],
      ['crew', 'Crew'],
    ],
  ],
  clip: [
    'Move',
    [
      ['idle', 'Idle'],
      ['run', 'Run'],
      ['swing', 'Swing'],
    ],
  ],
  cloud: [
    'Cloud',
    [
      ['0', 'JARL'],
      ['1', 'SPIDER'],
      ['2', 'INK'],
      ['3', 'COACH'],
    ],
  ],
  fog: [
    'Fog',
    [
      ['0', 'None'],
      ['0.3', 'Some'],
      ['0.5', 'Half'],
      ['0.75', 'Thick'],
      ['1', 'All'],
    ],
  ],
  quality: [
    'Quality',
    [
      ['auto', 'Auto'],
      ['0', 'Low'],
      ['1', 'Med'],
      ['2', 'High'],
    ],
  ],
};

/** Reads choices from the link, so any view can be shared: `?look&route=a&clip=swing`. */
export function stateFromLink(search: string): LookState {
  const q = new URLSearchParams(search);
  const state: LookState = { route: 'both', clip: 'idle', cloud: '0', fog: '0.5', quality: 'auto' };
  for (const key of Object.keys(CHOICES) as (keyof LookState)[]) {
    const wanted = q.get(key);
    if (CHOICES[key][1].some(([value]) => value === wanted)) Object.assign(state, { [key]: wanted });
  }
  return state;
}

export function buildPanel(root: HTMLElement, state: LookState, changed: (key: keyof LookState) => void): HTMLElement {
  const panel = document.createElement('section');
  panel.className = 'look-panel';
  panel.setAttribute('aria-label', 'Look settings');
  const marks: (() => void)[] = [];
  for (const key of Object.keys(CHOICES) as (keyof LookState)[]) {
    const [label, options] = CHOICES[key];
    const group = document.createElement('div');
    group.className = 'look-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    const title = document.createElement('span');
    title.textContent = label;
    group.append(title);
    options.forEach(([value, text]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.dataset[key] = value;
      const mark = () => {
        b.setAttribute('aria-pressed', String(state[key] === value));
        // only JARL has moves in this gate, so the crew view just stands
        b.disabled = key === 'clip' && value !== 'idle' && state.route === 'crew';
      };
      marks.push(mark);
      mark();
      b.addEventListener('click', () => {
        Object.assign(state, { [key]: value });
        changed(key);
        for (const refresh of marks) refresh();
      });
      group.append(b);
    });
    panel.append(group);
  }
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'look-toggle';
  const show = (open: boolean) => {
    panel.hidden = !open;
    toggle.textContent = open ? 'Hide' : 'Menu';
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => show(panel.hidden !== false));
  show(!new URLSearchParams(location.search).has('clean'));
  const stats = document.createElement('output');
  stats.className = 'look-stats';
  const hint = document.createElement('p');
  hint.className = 'look-hint';
  hint.textContent = 'Drag anywhere to leave a cloud';
  const turn = document.createElement('p');
  turn.className = 'look-turn';
  turn.textContent = 'Turn your phone sideways. The street is wide.';
  root.append(panel, toggle, stats, hint, turn);
  return stats;
}
