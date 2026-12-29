// Rebuilds every sprite and background: `npm run art`. Needs Python 3 with Pillow and numpy, and Blender 4.2 or newer.
// `npm run art -- --fast` reuses the last Blender passes, for changes that only touch the Python side.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';

const MAC = '/Applications/Blender.app/Contents/MacOS/Blender';
const blender = existsSync(MAC) ? MAC : 'blender';
const fast = process.argv.includes('--fast');
const passes = 'artifacts/blender/jarl';
mkdirSync(passes, { recursive: true });

const run = (cmd, args) =>
  new Promise((ok, fail) => {
    const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
    const p = spawn(cmd, args, { env, stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('error', fail);
    p.on('exit', (code) => (code === 0 ? ok() : fail(new Error(`${cmd} ${args.join(' ')} exited with ${code}`))));
  });

const render = (clip) => run(blender, ['-b', '--python-exit-code', '1', '--python', 'tools/blender/jarl_a.py', '--', passes, clip]);
await Promise.all([run('python3', ['tools/scene/fall.py', 'src/assets/scene']), ...(fast ? [] : ['idle', 'run', 'swing'].map(render))]);
await run('python3', ['tools/sprites/pack.py', passes, 'src/assets/heroes']);
console.log('Art rebuilt in src/assets/');
