const root = document.querySelector<HTMLElement>('#app');

function say(text: string): void {
  const note = document.createElement('p');
  note.className = 'note';
  note.textContent = text;
  root?.replaceChildren(note);
}

async function start(app: HTMLElement): Promise<void> {
  if (new URLSearchParams(location.search).has('jukebox')) return (await import('./ui/jukebox')).jukebox(app);
  const [{ App }, { NoWebGL2 }] = await Promise.all([import('./game/app/app'), import('./render/gameView')]);
  await App.start(app).catch((error: unknown) => {
    const missing = error instanceof NoWebGL2 || !document.createElement('canvas').getContext('webgl2');
    if (!missing) throw error;
    say('This game needs WebGL 2. Try an up to date Safari, Chrome or Firefox.');
  });
}

if (root) {
  start(root).catch((error: unknown) => {
    console.error(error);
    say('The game could not load. Check your connection and refresh.');
  });
}
