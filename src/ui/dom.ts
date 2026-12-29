/** Makes an element with a class, text and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
  ...children: Node[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

export function button(text: string, click: () => void, className = ''): HTMLButtonElement {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
}

/** A row of buttons where one is always chosen. */
export function choice<T>(label: string, options: readonly (readonly [T, string])[], now: T, pick: (value: T) => void): HTMLElement {
  const row = el('div', 'row');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  const all = options.map(([value, text]) => {
    const b = button(text, () => {
      pick(value);
      for (const o of all) o.setAttribute('aria-pressed', String(o === b));
    });
    b.setAttribute('aria-pressed', String(value === now));
    return b;
  });
  row.append(...all);
  return row;
}
