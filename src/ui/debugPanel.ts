import { defaultTuning, type Tuning } from '../sim/tuning';
import { button, el } from './dom';

const KEY = 'lastbowl.tuning.v1';
type Groups = Record<string, Record<string, number>>;

/** Only the numbers that differ from the defaults. */
export function changes(now: Tuning): Groups {
  const base = defaultTuning() as unknown as Groups;
  const out: Groups = {};
  for (const [group, values] of Object.entries(now as unknown as Groups))
    for (const [key, v] of Object.entries(values)) if (v !== base[group]?.[key]) (out[group] ??= {})[key] = v;
  return out;
}

/** Copies known numbers from saved or pasted values onto a tuning. Anything else is ignored. */
export function applyTuning(to: Tuning, from: unknown): void {
  if (!from || typeof from !== 'object') return;
  for (const [group, values] of Object.entries(to as unknown as Groups))
    for (const key of Object.keys(values)) {
      const v = (from as Partial<Groups>)[group]?.[key];
      if (typeof v === 'number' && Number.isFinite(v)) values[key] = v;
    }
}

export function savedTuning(): Tuning {
  const t = defaultTuning();
  try {
    applyTuning(t, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    // start from the defaults
  }
  return t;
}

/** One tap changes a value by a sensible amount: about a twentieth of the default, rounded to a clean number. */
export function stepSize(base: number): number {
  const raw = Math.abs(base) / 20 || 0.05;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / unit;
  return Number((unit * (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10)).toPrecision(1));
}

const words = (key: string): string => key.replace(/([A-Z0-9]+)/g, ' $1').toLowerCase();

/** Works without https, where phones refuse the clipboard: then the text is shown, already selected. */
async function copy(text: string, box: HTMLTextAreaElement, note: (s: string) => void): Promise<void> {
  box.hidden = false;
  box.value = text;
  box.focus();
  box.select();
  try {
    if (navigator.clipboard && isSecureContext) await navigator.clipboard.writeText(text);
    else if (!document.execCommand('copy')) throw new Error('refused');
    note('Copied');
  } catch {
    note('Hold the box to copy');
  }
}

export interface DebugExtras {
  tools: readonly (readonly [string, () => void])[];
}

/** The tuning drawer behind `?debug`. Built for thumbs: big plus and minus keys, one group open at a time. */
export function debugPanel(tune: Tuning, { tools }: DebugExtras): { root: HTMLElement; stats: HTMLElement } {
  const base = defaultTuning() as unknown as Groups;
  const panel = el('aside', 'debug panel-debug');
  panel.hidden = true;
  const stats = el('output', 'stats');
  const box = el('textarea');
  box.hidden = true;
  box.setAttribute('aria-label', 'Tuning values');
  const refreshers: (() => void)[] = [];
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(changes(tune)));
    } catch {
      // not saved, still active
    }
  };
  const top = el('div', 'row');
  const copyChanged = button(
    'Copy changes',
    () => void copy(JSON.stringify(changes(tune), null, 1), box, (s) => (copyChanged.textContent = s)),
  );
  const copyAll = button('Copy all', () => void copy(JSON.stringify(tune, null, 1), box, (s) => (copyAll.textContent = s)));
  const reset = button('Reset all', () => {
    applyTuning(tune, defaultTuning());
    save();
    for (const r of refreshers) r();
  });
  top.append(copyChanged, copyAll, reset, ...tools.map(([name, run]) => button(name, run)));
  panel.append(stats, top, box);
  for (const [group, values] of Object.entries(tune as unknown as Groups)) {
    const details = el('details');
    details.name = 'tuning';
    details.append(el('summary', '', words(group)));
    for (const key of Object.keys(values)) {
      const start = base[group]?.[key] ?? 0;
      const by = stepSize(start);
      const input = el('input');
      input.inputMode = 'decimal';
      input.setAttribute('aria-label', `${group} ${key}`);
      const label = el('label', '', words(key));
      const show = () => {
        input.value = String(values[key]);
        label.classList.toggle('changed', values[key] !== start);
      };
      const set = (v: number) => {
        if (Number.isFinite(v)) values[key] = Number(Math.max(0, v).toFixed(4));
        show();
        save();
      };
      const nudge = (sign: number, text: string) => {
        const b = button(text, () => set((values[key] ?? 0) + by * sign));
        b.setAttribute('aria-label', `${group} ${key} ${sign > 0 ? 'up' : 'down'}`);
        return b;
      };
      input.addEventListener('change', () => set(Number(input.value)));
      label.append(nudge(-1, '-'), input, nudge(1, '+'));
      refreshers.push(show);
      show();
      details.append(label);
    }
    panel.append(details);
  }
  const toggle = button('Tune', () => {
    panel.hidden = !panel.hidden;
    toggle.textContent = panel.hidden ? 'Tune' : 'Close';
  });
  toggle.classList.add('debug-toggle');
  return { root: el('div', '', '', panel, toggle), stats };
}
