import { expect, it } from 'vitest';
import { AdaptiveResolution } from './resolution';

/** Runs for a while on a made-up device, described by how long it takes to draw at a given scale. */
const run = (seconds: number, frameTime: (scale: number) => number) => {
  const resolution = new AdaptiveResolution();
  for (let t = 0; t < seconds; ) {
    const dt = frameTime(resolution.scale);
    resolution.update(dt);
    t += dt;
  }
  return resolution.scale;
};

it('leaves a fast device alone', () => {
  expect(run(20, () => 1 / 60)).toBe(1);
});

it('lowers the resolution until the frames are on time', () => {
  const pixelBound = (scale: number) => Math.max(1 / 60, 0.034 * scale * scale);
  const scale = run(30, pixelBound);
  expect(scale).toBeLessThan(1);
  expect(pixelBound(scale)).toBeLessThanOrEqual(1 / 45);
});

it('gives the sharpness back when the limit was not the pixels', () => {
  expect(run(30, () => 1 / 30)).toBe(1);
});

it('never goes below half', () => {
  expect(run(60, (scale) => 0.2 * scale)).toBe(0.5);
});

it('is not fooled by a single long pause', () => {
  let frames = 0;
  expect(run(60, () => (++frames === 600 ? 30 : 1 / 60))).toBe(1);
});

it('also helps a device so slow that every frame looks like a pause', () => {
  expect(run(60, (scale) => 0.4 * scale * scale)).toBeLessThan(1);
});

it('ignores a slow start', () => {
  let t = 0;
  expect(run(20, () => ((t += 0.05) < 2.5 ? 0.05 : 1 / 60))).toBe(1);
});

it('tries again when a heavier chapter comes along', () => {
  let t = 0;
  const scale = run(60, (current) => {
    const dt = t < 20 ? 1 / 30 : Math.max(1 / 30, 0.08 * current * current);
    t += dt;
    return dt;
  });
  expect(scale).toBeLessThan(1);
});
