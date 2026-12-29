import { WebGLRenderer } from 'pixi.js';
import { Pipeline } from '../../render/pipeline';
import { AutoQuality, TIERS } from '../../render/quality';
import { CAMERA_WRAP } from '../../render/street';
import { fitView, WORLD, type View } from '../../render/view';
import { buildPanel, stateFromLink } from './panel';
import { trackDrag } from './drag';
import { LookScene } from './scene';
import './look.css';

export class NoWebGL2 extends Error {}

const STEP_MS = 1000 / 60;

/** Gate 1's viewer: one street, both art routes, every effect. Opened with `?look`. */
export async function startLook(root: HTMLElement): Promise<void> {
  document.body.classList.add('look');
  root.replaceChildren();
  const state = stateFromLink(location.search);
  const renderer = new WebGLRenderer();
  await renderer.init({
    preferWebGLVersion: 2,
    antialias: false,
    background: 0x07060d,
    autoDensity: true,
    powerPreference: 'high-performance',
  });
  // Pixi quietly falls back to WebGL 1, where our shader cannot compile
  if (renderer.context.webGLVersion !== 2) throw new NoWebGL2();
  const canvas = renderer.canvas as HTMLCanvasElement;
  root.append(canvas);

  const scene = new LookScene(state);
  const pipeline = new Pipeline(renderer, scene.holes);
  await scene.load(pipeline);
  const auto = new AutoQuality();
  const stats = buildPanel(root, state, (key) => {
    if (key === 'route' || key === 'clip') scene.restart();
  });

  let view: View;
  const resize = () => {
    view = fitView(innerWidth, innerHeight, devicePixelRatio || 1);
    renderer.resize(innerWidth, innerHeight, view.resolution);
    pipeline.resize(view);
    scene.width = view.width;
    scene.layout();
  };
  resize();
  scene.restart();
  addEventListener('resize', resize);
  trackDrag(canvas, (x, y) => [(x * view.resolution - view.x) / view.scale, (y * view.resolution - view.y) / view.scale], scene);

  let last = performance.now();
  let owed = 0;
  const loop = (now: number) => {
    const ms = now - last;
    last = now;
    if (ms < 250 && auto.frame(ms)) {
      const tier = state.quality === 'auto' ? auto.tier : Number(state.quality);
      stats.textContent = `${Math.round(auto.fps)} fps, ${auto.worst.toFixed(1)} ms, ${TIERS[tier]}, ${view.width}x${WORLD.height} at ${view.scale}x`;
    }
    const quality = state.quality === 'auto' ? auto.tier : Number(state.quality);
    // a slow frame catches up by at most five steps, so a stall never snowballs
    owed = Math.min(owed + ms, STEP_MS * 5);
    while (owed >= STEP_MS - 0.5) {
      scene.step(quality);
      owed -= STEP_MS;
    }
    const lights = scene.draw(quality === 0);
    pipeline.render({
      camera: Math.round(scene.camera) % CAMERA_WRAP,
      time: scene.time,
      fog: Number(state.fog),
      quality,
      lights,
      shake: Math.round(scene.shake),
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
