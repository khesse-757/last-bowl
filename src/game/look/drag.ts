import type { LookScene } from './scene';

/** Fingers and the mouse leave gas along their path. Several fingers work at once. */
export function trackDrag(canvas: HTMLCanvasElement, toWorld: (x: number, y: number) => [number, number], scene: LookScene): void {
  const held = new Map<number, [number, number]>();
  const spacing = 9;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    const at = toWorld(e.offsetX, e.offsetY);
    held.set(e.pointerId, at);
    for (let i = 0; i < 4; i++) scene.puff(...at, 0, 0);
    document.querySelector('.look-hint')?.remove();
  });
  canvas.addEventListener('pointermove', (e) => {
    const from = held.get(e.pointerId);
    if (!from) return;
    const to = toWorld(e.offsetX, e.offsetY);
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy);
    if (length < spacing) return;
    const count = Math.min(Math.floor(length / spacing), 8);
    for (let i = 1; i <= count; i++) scene.puff(from[0] + (dx * i) / count, from[1] + (dy * i) / count, dx * 0.03, dy * 0.03);
    held.set(e.pointerId, to);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(type, (e) => held.delete(e.pointerId));
}
