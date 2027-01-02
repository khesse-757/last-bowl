import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync('src/style.css', 'utf8') + readFileSync('src/menus.css', 'utf8');

it('no two animations share a name, or the second one moves what belongs to the first', () => {
  const names = [...css.matchAll(/@keyframes (\S+)/g)].map((m) => m[1]);
  expect(names.length).toBeGreaterThan(3);
  expect([...new Set(names)]).toEqual(names);
});

it('the words on the first screen only change their light, never their place or size', () => {
  const rule = /@keyframes invite \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  expect(rule).toContain('opacity');
  expect(rule).not.toMatch(/transform|margin|padding|font-size|box-shadow/);
});
