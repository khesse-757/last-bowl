// Everything that has to pass before a commit, side by side. Each part shows its words when it is done.
import { spawn } from 'node:child_process';

const PARTS = {
  lint: ['npm', 'run', 'lint'],
  types: ['npm', 'run', 'typecheck'],
  tests: ['npm', 'run', 'test'],
  secrets: ['node', 'scripts/check-secrets.mjs', '--tracked'],
  names: ['node', 'scripts/check-names.mjs'],
};

const run = ([name, [cmd, ...args]]) =>
  new Promise((done) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let text = '';
    for (const s of [p.stdout, p.stderr]) s.on('data', (d) => (text += d));
    p.on('close', (code) => {
      console.log(`\n== ${name}: ${code ? 'FAILED' : 'passed'}\n${text.trim()}`);
      done(code ? name : null);
    });
  });

const failed = (await Promise.all(Object.entries(PARTS).map(run))).filter(Boolean);
console.log(failed.length ? `\nFAILED: ${failed.join(', ')}` : '\nEverything passed');
process.exit(failed.length ? 1 : 0);
