import { ACESFilmicToneMapping, Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils, PerspectiveCamera, PointLight, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { takes, type Film } from './content/story';
import { createJourney, type Shot } from './core/camera';
import { clamp, fitFov } from './core/math';
import { AdaptiveResolution } from './core/resolution';
import { createLens } from './lens';
import { createDust } from './scene/dust';
import type { Frame, Part } from './scene/part';
import { createSet } from './scene/set';
import { createVeil } from './scene/veil';

/** Phones have small screens, hot chips and little memory. The rest adapts while it runs. `?phone` forces it in dev. */
const PHONE = matchMedia('(pointer: coarse)').matches || (import.meta.env.DEV && location.search.includes('phone'));
export const QUALITY = PHONE
  ? { pixelRatio: 1.5, pixels: 1.4e6, msaa: 2, discSamples: 16, detail: 0.45 }
  : { pixelRatio: 2, pixels: 3.6e6, msaa: 4, discSamples: 28, detail: 1 };

export type Stage = ReturnType<typeof createStage>;

export interface Take {
  s: number;
  time: number;
  dt: number;
  pointer: Vector2;
  /** 0 holds the camera still (reduced motion), 1 lets it lean toward the pointer. */
  lean: number;
  film: Film;
  grainFrame: number;
}

/** Throws if there is no WebGL, or only a software one: the caller then shows the plain page. */
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false, failIfMajorPerformanceCaveat: true });
  const dispose = () => {
    renderer.dispose();
    renderer.forceContextLoss();
  };
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) {
    dispose();
    throw new Error('This device cannot draw light brighter than white');
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  let lens: ReturnType<typeof createLens>;
  try {
    lens = createLens(renderer, { msaa: QUALITY.msaa, discSamples: QUALITY.discSamples });
  } catch (error) {
    dispose(); // the caller never gets a stage to dispose
    throw error;
  }
  const camera = new PerspectiveCamera(50, 1, 0.1, 400);
  const scene = new Scene();
  scene.background = new Color();
  scene.fog = new FogExp2(0, 0.02); // every built-in material shares this haze
  const shoot = createJourney(takes);
  const shot: Shot = { position: new Vector3(), target: new Vector3(), fov: 50, roll: 0 };
  let parts: readonly Part[] = [];

  // lights live at the root for the whole film and only change intensity: adding or hiding one recompiles every material
  const sky = new HemisphereLight(0x9aa6c0, 0x0c0d10, 1.4);
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-20, 40, 30);
  const glow = new PointLight(0xffffff, 0, 30, 1.6);
  glow.position.set(0, 1.6, 0);
  scene.add(sky, key, glow);

  let stale = true;
  new ResizeObserver(() => (stale = true)).observe(canvas);
  addEventListener('resize', () => (stale = true));
  const resolution = new AdaptiveResolution();
  /** Call once per frame with the real time since the last one. */
  const fit = (elapsed: number) => {
    if (resolution.update(elapsed)) stale = true;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!stale || !width || !height) return;
    stale = false;
    // cap by total pixels, not only by DPR: a 4K screen at DPR 2 would be 33 M pixels of post-processing
    const pixelRatio = Math.min(devicePixelRatio, QUALITY.pixelRatio, Math.sqrt(QUALITY.pixels / (width * height))) * resolution.scale;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    lens.setSize(canvas.width, canvas.height, pixelRatio);
    camera.aspect = width / height;
  };

  const place = (s: number, pointer: Vector2, lean: number) => {
    shoot(s, shot);
    const { position, target } = shot;
    camera.position.copy(position);
    camera.lookAt(target);
    camera.rotateZ(MathUtils.degToRad(shot.roll));
    // a little parallax toward the pointer, proportional to how far the subject is
    const reach = Math.min(position.distanceTo(target) * 0.03, 0.8) * lean;
    camera.translateX(pointer.x * reach);
    camera.translateY(pointer.y * reach * 0.6);
    camera.rotateY(pointer.x * 0.02 * lean);
    camera.rotateX(-pointer.y * 0.012 * lean);
    camera.near = clamp(position.distanceTo(target) * 0.05, 0.02, 0.1);
    camera.fov = fitFov(shot.fov, camera.aspect);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };

  const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

  /** Builds the set, reporting progress from 0 to 1. Fails if the context is lost meanwhile: half of it would be missing. */
  const open = (onProgress: (share: number) => void) =>
    new Promise<void>((resolve, reject) => {
      const lost = () => reject(new Error('The graphics context was lost while loading'));
      canvas.addEventListener('webglcontextlost', lost, { once: true });
      build(onProgress)
        .then(resolve, reject)
        .finally(() => canvas.removeEventListener('webglcontextlost', lost));
    });

  const build = async (onProgress: (share: number) => void) => {
    const built: Part[] = [];
    const add = async (list: Part[], share: number) => {
      for (const part of list) {
        built.push(part);
        scene.add(part.object);
      }
      onProgress(share);
      await breathe(); // let the progress figure paint
    };
    await add(createSet(QUALITY.detail), 0.5);
    await add([createDust(QUALITY.detail)], 0.7);
    await add([createVeil()], 0.75);
    // compile every shader now, with everything visible, instead of stuttering the first time each chapter shows up
    place(0, new Vector2(), 0);
    renderer.setRenderTarget(lens.picture);
    await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    parts = built;
    stale = true;
    onProgress(1);
  };

  /** Draws one frame of the film. */
  const render = ({ s, time, dt, pointer, lean, film, grainFrame }: Take) => {
    place(s, pointer, lean);
    const [r, g, b] = film.sky;
    (scene.background as Color).setRGB(r, g, b);
    (scene.fog as FogExp2).color.setRGB(r, g, b);
    (scene.fog as FogExp2).density = film.haze;
    glow.color.setRGB(film.accent[0], film.accent[1], film.accent[2]);
    glow.intensity = 40 * (1 - clamp((s - 3.6) / 1, 0, 1));
    const frame: Frame = { s, time, dt, pointer, camera, pixels: canvas.height, film };
    for (const part of parts) {
      part.object.visible = part.on(s);
      if (part.object.visible) part.update?.(frame);
    }
    renderer.toneMappingExposure = film.exposure;
    const focus = Math.max(camera.position.distanceTo(shot.target), 0.05); // always focused on what it looks at
    lens.render(() => renderer.render(scene, camera), camera, { ...film, focus, streakTint: streakTint.setRGB(film.accent[0], film.accent[1], film.accent[2]), grainFrame });
  };
  const streakTint = new Color();

  if (import.meta.env.DEV) Object.assign(window, { __scene: scene, __camera: camera, __renderer: renderer });
  return { renderer, fit, open, render, dispose, scale: () => resolution.scale };
}
