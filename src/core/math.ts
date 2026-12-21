export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Moves `current` toward `target`, closing the same fraction of the gap per second
 * at any frame rate. A plain `lerp(a, b, 0.1)` per frame would run twice as fast at 120 Hz.
 */
export const damp = (current: number, target: number, rate: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-rate * dt));

/**
 * Vertical field of view that keeps a shot's subject in frame on narrow screens.
 * Three's fov is vertical, so a portrait phone would otherwise crop the sides away.
 * The square root is a compromise: full compensation would look like a fisheye.
 */
export const fitFov = (fovDeg: number, aspect: number, referenceAspect = 1.6) => {
  if (aspect >= referenceAspect) return fovDeg;
  const half = (fovDeg * Math.PI) / 360;
  return (Math.atan(Math.tan(half) * Math.sqrt(referenceAspect / aspect)) * 360) / Math.PI;
};
