import { BufferImageSource, Container, Geometry, Mesh, RenderTexture, Shader, Sprite, type Renderer } from 'pixi.js';
import type { FogHoles } from '../sim/fog';
import { FOG } from '../sim/fog';
import { Rng } from '../sim/rng';
import { makeNoise } from './noise';
import type { Show } from './screenShow';
import { fragment, MAX_LIGHTS, vertex } from './shaders/finish';
import { WORLD, type View } from './view';

export interface Light {
  x: number;
  y: number;
  radius: number;
  power: number;
  color: readonly [number, number, number];
}

export interface FrameInfo {
  camera: number;
  time: number;
  /** How much of the picture the stink covers, from the left, 0 to 1. */
  fog: number;
  /** How thick it is where it is, 0 to 1. */
  thick: number;
  /** World pixels the picture is raised by. */
  lift: number;
  /** 0 low, 1 medium, 2 high. */
  quality: number;
  lights: readonly Light[];
  shake: readonly [number, number];
  /** The one full screen effect of this moment. */
  show: Show;
}

/** Draws the world small, finishes it in one shader pass, then shows it at a whole number scale. */
export class Pipeline {
  readonly scene = new Container();
  readonly normals = new Container();
  readonly gas = new Container();
  private readonly screen = new Container();
  private readonly targets: { scene: RenderTexture; normals: RenderTexture; gas: RenderTexture; out: RenderTexture };
  /** The last picture of the place before, and the first one of the next. Both only while the crew travels. */
  readonly old: Sprite;
  readonly now: Sprite;
  private readonly spare: { old: RenderTexture; now: RenderTexture };
  private readonly picture: Sprite;
  private readonly quad: Mesh<Geometry, Shader>;
  private readonly holes: BufferImageSource;
  private readonly holeBytes: Uint8Array;

  constructor(
    private readonly renderer: Renderer,
    private readonly fog: FogHoles,
  ) {
    const make = (format: 'rgba8unorm' | 'rgba16float', smooth: boolean) =>
      RenderTexture.create({
        width: WORLD.minWidth,
        height: WORLD.height,
        format,
        scaleMode: smooth ? 'linear' : 'nearest',
        antialias: false,
        // tells the picture when its size changes, or a turned phone keeps the old width
        dynamic: true,
      });
    const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
    const deep = gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float');
    this.targets = {
      scene: make('rgba8unorm', false),
      normals: make('rgba8unorm', false),
      gas: make(deep ? 'rgba16float' : 'rgba8unorm', true),
      out: make('rgba8unorm', false),
    };
    this.spare = { old: make('rgba8unorm', false), now: make('rgba8unorm', false) };
    this.old = new Sprite(this.spare.old);
    this.now = new Sprite(this.spare.now);
    this.picture = new Sprite(this.targets.out);
    this.screen.addChild(this.picture);

    this.holeBytes = new Uint8Array(fog.cols * fog.rows * 4);
    this.holes = new BufferImageSource({
      resource: this.holeBytes,
      width: fog.cols,
      height: fog.rows,
      format: 'rgba8unorm',
      scaleMode: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'clamp-to-edge',
      alphaMode: 'no-premultiply-alpha',
    });
    const shader = Shader.from({
      gl: { vertex, fragment },
      resources: {
        uScene: this.targets.scene.source,
        uNormals: this.targets.normals.source,
        uGas: this.targets.gas.source,
        uClear: this.holes,
        uNoise: makeNoise(new Rng(77)),
        look: {
          uSize: { value: new Float32Array([WORLD.minWidth, WORLD.height]), type: 'vec2<f32>' },
          uClearSize: { value: new Float32Array([fog.cols * FOG.cell, fog.rows * FOG.cell]), type: 'vec2<f32>' },
          uCamera: { value: 0, type: 'f32' },
          uTime: { value: 0, type: 'f32' },
          uFog: { value: 0.5, type: 'f32' },
          uThick: { value: 1, type: 'f32' },
          uLift: { value: 0, type: 'f32' },
          uQuality: { value: 1, type: 'f32' },
          uAmbient: { value: new Float32Array([0.8, 0.75, 0.93]), type: 'vec3<f32>' },
          uLights: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
          uLightColors: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
          uLightCount: { value: 0, type: 'i32' },
          uDim: { value: 0, type: 'f32' },
          uBlast: { value: new Float32Array(4), type: 'vec4<f32>' },
          uBlastA: { value: new Float32Array(3), type: 'vec3<f32>' },
          uBlastB: { value: new Float32Array(3), type: 'vec3<f32>' },
        },
      },
    });
    const geometry = new Geometry({ attributes: { aPosition: [-1, -1, 3, -1, -1, 3] } });
    this.quad = new Mesh({ geometry, shader });
  }

  resize(view: View): void {
    const { scene, normals, gas, out } = this.targets;
    for (const t of [scene, normals, gas, out, this.spare.old, this.spare.now]) t.resize(view.width, WORLD.height);
    this.picture.position.set(view.x / view.resolution, view.y / view.resolution);
    this.picture.scale.set(view.scale / view.resolution);
  }

  /** Keeps what is on screen right now, for the way out of here. */
  keep(): void {
    const seen = new Sprite(this.targets.out);
    this.renderer.render({ container: seen, target: this.spare.old, clear: true });
    seen.destroy();
  }

  /** `over` is drawn instead of the plain picture. It gets that picture as `now`. */
  render(frame: FrameInfo, over?: Container): void {
    this.upload(frame);
    const { renderer, targets } = this;
    renderer.render({ container: this.scene, target: targets.scene, clear: true });
    renderer.render({ container: this.normals, target: targets.normals, clear: true, clearColor: [0, 0, 0, 0] });
    renderer.render({ container: this.gas, target: targets.gas, clear: true, clearColor: [0, 0, 0, 0] });
    renderer.render({ container: this.quad, target: over ? this.spare.now : targets.out, clear: true });
    if (over) renderer.render({ container: over, target: targets.out, clear: true });
    this.screen.position.set(frame.shake[0] * this.picture.scale.x, frame.shake[1] * this.picture.scale.y);
    renderer.render({ container: this.screen });
  }

  private upload(frame: FrameInfo): void {
    const group = this.quad.shader?.resources.look as { uniforms: Record<string, number | Float32Array>; update(): void };
    const u = group.uniforms;
    (u.uSize as Float32Array)[0] = this.targets.scene.width;
    u.uCamera = frame.camera;
    u.uTime = frame.time;
    u.uFog = frame.fog;
    u.uThick = frame.thick;
    u.uLift = frame.lift;
    u.uQuality = frame.quality;
    u.uDim = frame.show.dim;
    (u.uBlast as Float32Array).set(frame.show.blast);
    (u.uBlastA as Float32Array).set(frame.show.a);
    (u.uBlastB as Float32Array).set(frame.show.b);
    const lights = frame.lights.slice(0, MAX_LIGHTS);
    u.uLightCount = lights.length;
    lights.forEach((l, i) => {
      (u.uLights as Float32Array).set([l.x, l.y, l.radius, l.power], i * 4);
      (u.uLightColors as Float32Array).set([...l.color, 1], i * 4);
    });
    group.update();
    const { clear } = this.fog;
    for (let i = 0; i < clear.length; i++) this.holeBytes[i * 4] = (clear[i] ?? 0) * 255;
    this.holes.update();
  }
}
