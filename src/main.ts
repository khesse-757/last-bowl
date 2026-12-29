// Placeholder front page. The viewer for Gate 1 opens with ?look.
const app = document.querySelector<HTMLElement>('#app');

if (app && new URLSearchParams(location.search).has('look')) {
  openLook(app).catch((error: unknown) => {
    console.error(error);
    app.textContent = 'The viewer could not load. Check your connection and refresh.';
  });
} else {
  rotateStatus();
}

function rotateStatus(): void {
  const status = document.querySelector<HTMLParagraphElement>('#status');
  const lines = ['The broth is still simmering.', 'Something smells. We are looking into it.', 'Do not check the soccer bag.'];
  let line = 0;
  setInterval(() => {
    line = (line + 1) % lines.length;
    if (status) status.textContent = lines[line] ?? '';
  }, 4000);
}

async function openLook(root: HTMLElement): Promise<void> {
  const { startLook, NoWebGL2 } = await import('./game/look');
  await startLook(root).catch((error: unknown) => {
    const missing = error instanceof NoWebGL2 || !document.createElement('canvas').getContext('webgl2');
    if (!missing) throw error;
    root.textContent = 'This viewer needs WebGL 2. Try an up to date Safari, Chrome or Firefox.';
  });
}
