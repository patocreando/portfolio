import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';
import { sequence } from '../core/noise';
import type { Part } from './part';

/** Side of the box of dust that travels with the camera, in metres. */
const BOX = 24;

/**
 * Specks that wrap round the camera: whatever leaves the box at one side comes back at the other,
 * so a few thousand points read as an endless space. The wrap is done on the GPU, CPU cost is zero.
 */
export function createDust(detail: number): Part {
  const count = Math.round(6000 * detail);
  const random = sequence(11);
  const positions = new Float32Array(count * 3).map(() => random() * BOX);
  const seeds = new Float32Array(count).map(random);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 1));

  const uniforms = {
    time: { value: 0 },
    pixels: { value: 1000 },
    tint: { value: new Color() },
  };
  const object = new Points(
    geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float seed;
        uniform float time, pixels;
        varying float vFade;
        const float BOX = ${BOX.toFixed(1)};
        void main() {
          vec3 drift = vec3(sin(time * 0.1 + seed * 6.28), cos(time * 0.07 + seed * 9.0), 0.0) * 0.4;
          // place every speck in the box centred on the camera
          vec3 p = mod(position + drift - cameraPosition + BOX * 0.5, BOX) - BOX * 0.5 + cameraPosition;
          vec4 view = viewMatrix * vec4(p, 1.0);
          float away = length(p - cameraPosition) / (BOX * 0.5);
          vFade = (1.0 - smoothstep(0.6, 1.0, away)) * smoothstep(0.05, 0.4, -view.z); // no popping at the edges, nothing in the lens
          gl_Position = projectionMatrix * view;
          gl_PointSize = max(pixels * 0.0025 * (0.4 + seed) / -view.z, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 tint;
        varying float vFade;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(tint * vFade * (1.0 - smoothstep(0.2, 0.5, r)), 1.0);
        }
      `,
    }),
  );
  object.frustumCulled = false; // its bounds are wherever the camera is
  return {
    object,
    on: () => true,
    update({ time, pixels, film }) {
      uniforms.time.value = time;
      uniforms.pixels.value = pixels;
      uniforms.tint.value.setRGB(0.35 + film.accent[0]! * 0.25, 0.35 + film.accent[1]! * 0.25, 0.35 + film.accent[2]! * 0.25);
    },
  };
}
