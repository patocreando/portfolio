import {
  BoxGeometry,
  Color,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { sequence } from '../core/noise';
import type { Part } from './part';

/**
 * The grey-box set. Replace each piece with the real thing once the camera and the pacing are right:
 * judging a journey is much easier with plain shapes than with finished art.
 * Everything is procedural and seeded, so it looks the same on every load and downloads nothing.
 */
export function createSet(detail: number): Part[] {
  const random = sequence(7);
  const between = (low: number, high: number) => low + random() * (high - low);
  const stone = new MeshStandardMaterial({ color: 0x4a4e57, roughness: 0.85, metalness: 0.1, flatShading: true });

  // floating rocks all along the way, kept clear of the camera's corridor
  const count = Math.round(900 * detail);
  const rocks = new InstancedMesh(new DodecahedronGeometry(1, 0), stone, count);
  const matrix = new Matrix4();
  const at = new Vector3();
  const turn = new Quaternion();
  const size = new Vector3();
  for (let i = 0; i < count; i++) {
    do at.set(between(-60, 60), between(-20, 40), between(-110, 30));
    while (Math.abs(at.x) < 6 && at.y > -4 && at.y < 12); // never through the lens
    turn.setFromAxisAngle(new Vector3(random(), random(), random()).normalize(), random() * Math.PI);
    size.setScalar(between(0.15, 1) ** 2 * 3);
    rocks.setMatrixAt(i, matrix.compose(at, turn, size));
  }
  rocks.castShadow = rocks.receiveShadow = false;

  // the object: a core that gives off the chapter's colour
  const glow = new MeshBasicMaterial({ color: new Color() });
  const core = new Group();
  const heart = new Mesh(new IcosahedronGeometry(0.9, 3), glow);
  heart.position.set(0, 1.6, 0);
  const shell = new Mesh(new IcosahedronGeometry(1.35, 1), new MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.4, metalness: 0.6, flatShading: true, wireframe: true }));
  shell.position.copy(heart.position);
  core.add(heart, shell);

  // the corridor: frames the camera flies through, each with a lit sill (that is what makes the flares)
  const frames = new Group();
  const beam = new BoxGeometry(1, 1, 1);
  const sill = new MeshBasicMaterial({ color: new Color() });
  const piece = (parent: Object3D, material: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, w: number, h: number) => {
    const mesh = new Mesh(beam, material);
    mesh.position.set(x, y, 0);
    mesh.scale.set(w, h, 0.3);
    parent.add(mesh);
  };
  for (let i = 0; i < 12; i++) {
    const frame = new Group();
    frame.position.set(0, 0, -12 - i * 6);
    frame.rotation.z = (i - 6) * 0.03;
    piece(frame, stone, -3.2, 2.5, 0.4, 5);
    piece(frame, stone, 3.2, 2.5, 0.4, 5);
    piece(frame, stone, 0, 5.1, 6.8, 0.4);
    piece(frame, sill, 0, -0.05, 6.8, 0.06);
    frames.add(frame);
  }

  const keepColour = (material: MeshBasicMaterial, strength: number) => (accent: readonly number[]) =>
    // brighter than white on purpose: only light above 1 blooms and streaks
    material.color.setRGB(accent[0]! * strength, accent[1]! * strength, accent[2]! * strength);
  const paintGlow = keepColour(glow, 2.2);
  const paintSill = keepColour(sill, 7);

  return [
    { object: rocks, on: () => true },
    {
      object: core, on: (s) => s < 4.6,
      update({ time, film }) {
        paintGlow(film.accent);
        shell.rotation.set(time * 0.05, time * 0.08, 0);
        heart.scale.setScalar(1 + Math.sin(time * 1.3) * 0.03);
      },
    },
    { object: frames, on: (s) => s > 3 && s < 6.8, update: ({ film }) => paintSill(film.accent) },
  ];
}
