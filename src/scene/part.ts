import type { Object3D, PerspectiveCamera, Vector2 } from 'three';
import type { Film } from '../content/story';

/** What every part of the set knows about the frame being drawn. */
export interface Frame {
  /** Story position. */
  s: number;
  /** Seconds; it stands still with reduced motion. */
  time: number;
  dt: number;
  /** Pointer from -1 to 1, smoothed. Always 0 on touch screens. */
  pointer: Vector2;
  camera: PerspectiveCamera;
  /** Height of the picture in real pixels. */
  pixels: number;
  film: Film;
}

/**
 * A piece of the set. It is only drawn while `on(s)` says so, so a chapter far away costs nothing.
 * Keep lights out of parts: a light that comes and goes changes the light count and every material
 * recompiles (a visible hitch). Put lights at the scene root and fade their intensity instead.
 */
export interface Part {
  object: Object3D;
  on(s: number): boolean;
  update?(frame: Frame): void;
}
