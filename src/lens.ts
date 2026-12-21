import {
  Color,
  DepthTexture,
  HalfFloatType,
  NoBlending,
  NormalBlending,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** What the lens does to the picture this frame. */
export interface LensState {
  /** Metres to the plane that is perfectly sharp. Never 0. */
  focus: number;
  /** Width of the lens opening in metres. 0 keeps everything sharp. */
  aperture: number;
  /** Share of the light that scatters into a halo, 0 to 1. */
  bloom: number;
  vignette: number;
  grain: number;
  /** Strength of the horizontal flares that bright lights leave on a wide-screen lens. */
  streak: number;
  streakTint: Color;
  /** Changes whenever the grain should; hold it still for still grain. */
  grainFrame: number;
}

export interface LensQuality {
  /** Samples per pixel of the main picture, for smooth edges. */
  msaa: number;
  /** Samples in each out-of-focus disc. */
  discSamples: number;
}

const BLOOM_LEVELS = 6;

const pass = (uniforms: Record<string, IUniform>, fragmentShader: string, defines = {}) =>
  new ShaderMaterial({
    uniforms,
    defines,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv;\n${fragmentShader}`,
  });

/**
 * Half the picture, with the blur radius of each point in alpha (pixels; negative when the
 * point is nearer than the focus). Everything soft is computed at this size: blur hides it.
 */
const FOCUS = /* glsl */ `
  #include <packing>
  uniform sampler2D picture;
  uniform sampler2D depth;
  uniform vec2 texel;
  uniform float near;
  uniform float far;
  uniform float focus;
  uniform float blurScale;
  uniform float blurLimit;

  void main() {
    vec2 o = texel * 0.25; // the middles of the four full-size pixels under this one
    float d = min(
      min(texture2D(depth, vUv + vec2(-o.x, -o.y)).r, texture2D(depth, vUv + vec2(o.x, -o.y)).r),
      min(texture2D(depth, vUv + vec2(-o.x, o.y)).r, texture2D(depth, vUv + vec2(o.x, o.y)).r)
    );
    float metres = -perspectiveDepthToViewZ(d, near, far);
    // thin lens: blur grows with the difference of the inverses, so the far distance levels off
    float blur = blurScale * (1.0 / focus - 1.0 / metres);
    gl_FragColor = vec4(texture2D(picture, vUv).rgb, clamp(blur, -blurLimit, blurLimit * 0.3)); // a star blurred any wider would vanish
  }
`;

/** Gathers a disc of light round each pixel. Alpha says how much of the result to use. */
const DISC = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float blurLimit;
  const float GOLDEN_ANGLE = 2.39996323;

  void main() {
    vec4 centre = texture2D(source, vUv);
    vec3 sum = centre.rgb;
    float total = 1.0;
    float spill = 0.0;
    for (int i = 0; i < SAMPLES; i++) {
      float radius = blurLimit * sqrt((float(i) + 0.5) / float(SAMPLES));
      float angle = float(i) * GOLDEN_ANGLE;
      vec4 tap = texture2D(source, vUv + vec2(cos(angle), sin(angle)) * radius * texel);
      float size = abs(tap.a);
      // something behind must not smear over a sharper edge in front of it
      if (tap.a > centre.a) size = min(size, abs(centre.a) * 2.0);
      float reaches = smoothstep(radius - 0.75, radius + 0.75, size);
      sum += mix(sum / total, tap.rgb, reaches);
      total += 1.0;
      // but something blurred in front does cover what is behind
      spill += tap.a < 0.0 ? reaches * blurLimit * blurLimit / max(size * size, 1.0) : 0.0;
    }
    float own = smoothstep(0.35, 1.2, abs(centre.a));
    gl_FragColor = vec4(sum / total, max(own, clamp(spill / float(SAMPLES), 0.0, 1.0)));
  }
`;

/** Halves a picture with 13 overlapping samples, so small lights don't flicker as they move. */
const SHRINK = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 texel;
  vec3 at(float x, float y) { return texture2D(source, vUv + vec2(x, y) * texel).rgb; }
  void main() {
    vec3 inner = at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
    vec3 sides = at(0.0, -2.0) + at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, 2.0);
    vec3 corners = at(-2.0, -2.0) + at(2.0, -2.0) + at(-2.0, 2.0) + at(2.0, 2.0);
    gl_FragColor = vec4(at(0.0, 0.0) * 0.125 + inner * 0.125 + sides * 0.0625 + corners * 0.03125, 1.0);
  }
`;

/** Enlarges a picture with a soft 3x3 brush, laid over the level above it. */
const GROW = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 texel;
  vec3 at(float x, float y) { return texture2D(source, vUv + vec2(x, y) * texel).rgb; }
  void main() {
    vec3 sides = at(0.0, -1.0) + at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, 1.0);
    vec3 corners = at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
    gl_FragColor = vec4(at(0.0, 0.0) * 0.25 + sides * 0.125 + corners * 0.0625, 0.68);
  }
`;

/** Smears the brightest lights sideways. Three times over, each with a longer step, makes a smooth long line. */
const STREAK = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float stride;
  uniform float threshold;
  void main() {
    vec3 sum = vec3(0.0);
    for (int i = -4; i <= 4; i++) {
      vec3 light = texture2D(source, vUv + vec2(float(i) * stride * texel.x, 0.0)).rgb;
      float peak = max(light.r, max(light.g, light.b));
      sum += light * max(peak - threshold, 0.0) / max(peak, 1e-4) * (1.0 - abs(float(i)) * 0.2);
    }
    gl_FragColor = vec4(sum / 5.0, 1.0);
  }
`;

const DEVELOP = /* glsl */ `
  #include <common>
  uniform sampler2D picture;
  uniform sampler2D soft;
  uniform sampler2D halo;
  uniform sampler2D flare;
  uniform vec3 streak;
  uniform float defocus;
  uniform float bloom;
  uniform float vignette;
  uniform float grain;
  uniform float grainFrame;
  uniform float grainSize;

  float noise(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  vec3 focused(vec2 at) {
    vec4 blurred = texture2D(soft, at);
    return mix(texture2D(picture, at).rgb, blurred.rgb, blurred.a * defocus);
  }

  void main() {
    vec2 fromCentre = vUv - 0.5;
    // glass bends blue more than red: toward the corners the colours come slightly apart
    vec2 fringe = fromCentre * dot(fromCentre, fromCentre) * 0.0025;
    vec3 light = vec3(focused(vUv + fringe).r, focused(vUv).g, focused(vUv - fringe).b);
    light = mix(light, texture2D(halo, vUv).rgb, bloom);
    light += texture2D(flare, vUv).rgb * streak;
    light *= 1.0 - vignette * smoothstep(0.1, 0.5, dot(fromCentre, fromCentre));

    gl_FragColor = vec4(light, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>

    // Grain belongs to the film, so it comes last, on the finished tones. Two throws make it
    // gather round zero, and the same noise hides the banding of the 8-bit sky.
    vec2 cell = floor(gl_FragCoord.xy / grainSize) + grainFrame * vec2(37.0, 17.0);
    float speck = noise(cell) + noise(cell + 191.7) - 1.0;
    float tone = luminance(gl_FragColor.rgb);
    gl_FragColor.rgb += speck * grain * mix(1.0, 0.45, tone);
  }
`;

/**
 * Everything between the 3D scene and the screen: focus, halo, vignette, grain.
 * It works on linear light, unclamped; only the last step turns that into screen colours.
 */
export function createLens(renderer: WebGLRenderer, { msaa, discSamples }: LensQuality) {
  const target = (options = {}) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, ...options });
  const picture = target({ samples: msaa, depthBuffer: true, depthTexture: new DepthTexture(1, 1) });
  const focused = target();
  const soft = target();
  const flares = [target(), target()] as const;
  const halos = Array.from({ length: BLOOM_LEVELS }, () => target());

  const texture = (value: Texture | null = null) => ({ value });
  const number = (value = 0) => ({ value });
  const halfTexel = { value: new Vector2() };
  const blurLimit = number(1);

  const focusPass = pass(
    {
      picture: texture(picture.texture), depth: texture(picture.depthTexture), texel: halfTexel,
      near: number(), far: number(), focus: number(1), blurScale: number(), blurLimit,
    },
    FOCUS,
  );
  const discPass = pass({ source: texture(focused.texture), texel: halfTexel, blurLimit }, DISC, { SAMPLES: discSamples });
  const shrinkPass = pass({ source: texture(), texel: { value: new Vector2() } }, SHRINK);
  const growPass = pass({ source: texture(), texel: { value: new Vector2() } }, GROW);
  const streakPass = pass({ source: texture(), texel: { value: new Vector2() }, stride: number(), threshold: number() }, STREAK);
  growPass.blending = NormalBlending;
  growPass.transparent = true;
  const developPass = pass(
    {
      picture: texture(picture.texture), soft: texture(soft.texture), halo: texture(halos[0]!.texture),
      flare: texture(flares[1].texture), streak: { value: new Color() },
      defocus: number(), bloom: number(), vignette: number(), grain: number(), grainFrame: number(), grainSize: number(1),
    },
    DEVELOP,
  );

  const quad = new FullScreenQuad();
  const run = (material: ShaderMaterial, into: WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(into);
    quad.render(renderer);
  };
  const runFrom = (material: ShaderMaterial, source: WebGLRenderTarget, into: WebGLRenderTarget) => {
    material.uniforms.source!.value = source.texture;
    (material.uniforms.texel!.value as Vector2).set(1 / source.width, 1 / source.height);
    run(material, into);
  };

  const setSize = (width: number, height: number, pixelRatio: number) => {
    const half = (n: number) => Math.max(1, Math.round(n / 2));
    picture.setSize(width, height);
    let [w, h] = [half(width), half(height)];
    focused.setSize(w, h);
    soft.setSize(w, h);
    halfTexel.value.set(1 / w, 1 / h);
    blurLimit.value = Math.max(2, h * 0.018);
    for (const halo of halos) halo.setSize((w = half(w)), (h = half(h)));
    for (const flare of flares) flare.setSize(halos[1]!.width, halos[1]!.height);
    developPass.uniforms.grainSize!.value = Math.max(1, Math.round(pixelRatio));
  };

  /** `draw` puts the worlds on the film, which is already in place as the render target. */
  const render = (draw: () => void, camera: PerspectiveCamera, state: LensState) => {
    const autoClear = renderer.autoClear;
    renderer.setRenderTarget(picture);
    renderer.autoClear = false;
    renderer.clear();
    draw();
    // each step covers its whole target, and GROW needs what is already there
    const f = focusPass.uniforms;
    f.near!.value = camera.near;
    f.far!.value = camera.far;
    f.focus!.value = state.focus;
    // The disc's width as a share of the picture's height is aperture / (2 tan(fov / 2)) times the
    // difference of the inverses. Half of that is a radius, in pixels of the half-size picture.
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    f.blurScale!.value = ((state.aperture / (2 * tangent)) * focused.height) / 2;
    run(focusPass, focused);
    const blurred = state.aperture > 0;
    if (blurred) run(discPass, soft); // the dearest step of all, so never for nothing

    halos.forEach((halo, i) => runFrom(shrinkPass, i ? halos[i - 1]! : blurred ? soft : focused, halo));
    [1, 5, 22].forEach((stride, i) => {
      streakPass.uniforms.stride!.value = stride;
      streakPass.uniforms.threshold!.value = i ? 0 : 1.1;
      runFrom(streakPass, i ? flares[i % 2]! : halos[1]!, flares[(i + 1) % 2]!);
    });
    for (let i = halos.length - 1; i > 0; i--) runFrom(growPass, halos[i]!, halos[i - 1]!);

    const d = developPass.uniforms;
    d.defocus!.value = blurred ? 1 : 0;
    d.bloom!.value = state.bloom;
    (d.streak!.value as Color).copy(state.streakTint).multiplyScalar(state.streak);
    d.vignette!.value = state.vignette;
    d.grain!.value = state.grain;
    d.grainFrame!.value = state.grainFrame;
    run(developPass, null);
    renderer.autoClear = autoClear;
  };

  return { setSize, render, picture };
}
