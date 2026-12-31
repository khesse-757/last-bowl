// Rebuilds every sprite and background: `npm run art`. Needs Python 3 with Pillow and numpy.
// Blender is only for vehicles and very large bosses, which do not exist yet. See tools/README.md.
import { spawn } from 'node:child_process';

const python = (args) =>
  new Promise((ok, fail) => {
    const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
    const p = spawn('python3', args, { env, stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('error', fail);
    p.on('exit', (code) => (code === 0 ? ok() : fail(new Error(`${args.join(' ')} exited with ${code}`))));
  });

await Promise.all([
  python(['tools/scene/fall.py', 'src/assets/scene']),
  python(['tools/scene/menu.py', 'src/assets/scene']),
  python(['tools/scene/rooms.py', 'src/assets/scene']),
  python(['tools/scene/convoy.py', 'src/assets/scene']),
  python(['tools/scene/block.py', 'src/assets/scene']),
  python(['tools/scene/finale.py', 'src/assets/scene']),
  python(['tools/sprites/pack.py', 'src/assets']),
  python(['tools/ui/font.py', 'src/ui/font.json', 'src/assets/ui/bowl.woff']),
]);
// the story, the ending and the icons are cut from the finished sprites, so they wait for them
await Promise.all([
  python(['tools/scene/payoff.py', 'src/assets/scene']),
  python(['tools/scene/story.py', 'src/assets/scene']),
  python(['tools/ui/icons.py', 'src/assets', 'public/icons']),
]);
console.log('Art rebuilt in src/assets/');
