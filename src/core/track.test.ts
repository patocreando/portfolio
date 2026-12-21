import { describe, expect, it } from 'vitest';
import { Track } from './track';

describe('Track', () => {
  it('passes through every key and holds at both ends', () => {
    const track = new Track([3, -1, 4]);
    expect([-5, 0, 1, 2, 9].map((s) => track.at(s))).toEqual([3, 3, -1, 4, 4]);
  });

  it('never leaves the range of the two keys it lies between', () => {
    const values = [0, 0, 1, 1000, 1000.1, 2, 2];
    const track = new Track(values);
    for (let s = 0; s <= values.length - 1; s += 0.01) {
      const i = Math.min(Math.floor(s), values.length - 2);
      const [low, high] = [Math.min(values[i]!, values[i + 1]!), Math.max(values[i]!, values[i + 1]!)];
      expect(track.at(s)).toBeGreaterThanOrEqual(low - 1e-9);
      expect(track.at(s)).toBeLessThanOrEqual(high + 1e-9);
    }
  });

  it('does not change speed abruptly at a key', () => {
    const track = new Track([0, 1, 5, 6]);
    const speed = (s: number, side: number) => (track.at(s + side * 1e-5) - track.at(s)) / (side * 1e-5);
    for (const s of [1, 2]) expect(speed(s, 1)).toBeCloseTo(speed(s, -1), 3);
  });
});
