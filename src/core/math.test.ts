import { describe, expect, it } from 'vitest';
import { damp, fitFov } from './math';
import { Spring } from './spring';

const run = (fps: number, seconds: number, step: (dt: number) => void) => {
  for (let i = 0; i < fps * seconds; i++) step(1 / fps);
};

describe('damp', () => {
  it('lands in the same place at 30 and at 120 fps', () => {
    const after = (fps: number) => {
      let x = 0;
      run(fps, 0.5, (dt) => (x = damp(x, 10, 5, dt)));
      return x;
    };
    expect(after(30)).toBeCloseTo(after(120), 8);
  });
});

describe('Spring', () => {
  it('lands in the same place at 30 and at 120 fps', () => {
    const after = (fps: number) => {
      const spring = new Spring(4);
      run(fps, 0.5, (dt) => spring.update(1, dt));
      return spring.value;
    };
    expect(after(30)).toBeCloseTo(after(120), 8);
  });

  it('reaches its target without overshooting', () => {
    const spring = new Spring(4);
    let highest = 0;
    run(60, 5, (dt) => (highest = Math.max(highest, spring.update(1, dt))));
    expect(highest).toBeLessThanOrEqual(1);
    expect(spring.value).toBeCloseTo(1, 4);
  });
});

describe('fitFov', () => {
  it('leaves wide screens alone and opens up on narrow ones', () => {
    expect(fitFov(40, 16 / 9)).toBe(40);
    expect(fitFov(40, 390 / 844)).toBeGreaterThan(60);
    expect(fitFov(40, 390 / 844)).toBeLessThan(80);
  });
});
