import { Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { veils } from '../content/story';
import { smoothstep } from '../core/math';
import type { Part } from './part';

const HALF = 0.36;
const nearest = (s: number) => veils.find(({ at }) => Math.abs(s - at) < HALF);

/** The light inside what the camera goes into. It opens from the middle and covers the change of take. */
export function createVeil(): Part {
  const uniforms = { colour: { value: new Color() }, amount: { value: 0 }, wide: { value: 1 } };
  const object = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        uniform vec3 colour;
        uniform float amount, wide;
        void main() {
          float r = length(vAt * vec2(wide, 1.0)) / length(vec2(wide, 1.0));
          gl_FragColor = vec4(colour * (1.15 - 0.4 * r), smoothstep(r, r + 0.7, amount * 1.7));
        }
      `,
    }),
  );
  object.frustumCulled = false;
  object.renderOrder = 10;
  return {
    object, on: (s) => Boolean(nearest(s)),
    update({ s, camera }) {
      const veil = nearest(s)!;
      uniforms.colour.value.fromArray(veil.colour);
      uniforms.amount.value = 1 - smoothstep(0.1, HALF, Math.abs(s - veil.at));
      uniforms.wide.value = camera.aspect;
    },
  };
}
