#!/usr/bin/env node
// Keeps real names out of the public repo. The list lives in .private/names.txt (never committed),
// one name per line, matched with its capital letters, so ordinary words are safe. With no list (as in CI) this passes.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const LIST = '.private/names.txt';
if (!existsSync(LIST)) {
  console.log('✓ Name check skipped (no local list)');
  process.exit(0);
}
const names = readFileSync(LIST, 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith('#'));
if (names.length === 0) process.exit(0);
const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const re = new RegExp(`\\b(${escaped.join('|')})\\b`);
const files = execFileSync('git', ['ls-files', '--cached'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const hits = files.filter((f) => {
  if (re.test(f)) return true;
  if (/\.(png|jpe?g|gif|webp|mp3|wav|ogg|woff2?|glb|ico)$/i.test(f) || f === 'package-lock.json') return false;
  try {
    return re.test(execFileSync('git', ['show', `:${f}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  } catch {
    return false;
  }
});
if (hits.length) {
  console.error('✗ A real name from the private list appears in:\n  ' + hits.join('\n  '));
  console.error('Use the handles JARL, SPIDER, INK and COACH instead.');
  process.exit(1);
}
console.log('✓ Name check passed');
