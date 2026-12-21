import { describe, expect, it } from 'vitest';
import { mixAt } from './mix';

describe('mixAt', () => {
  it('sounds the same on the way down and on the way back', () => {
    for (let s = 0; s <= 7; s += 0.37) expect(mixAt(s, 0.8)).toEqual(mixAt(s, -0.8));
  });

  it('keeps every gain between 0 and 1.5 and every tone audible', () => {
    for (let s = -1; s <= 8; s += 0.05) {
      const mix = mixAt(s, 5);
      for (const gain of [mix.deep, mix.chord, mix.rush]) expect(gain).toBeGreaterThanOrEqual(0), expect(gain).toBeLessThanOrEqual(1.5);
      for (const tone of [mix.chordTone, mix.rushTone]) expect(tone).toBeGreaterThan(20), expect(tone).toBeLessThan(20000);
    }
  });

  it('opens fully only at the end', () => {
    expect(mixAt(7, 0).chordTone).toBeGreaterThan(5 * mixAt(5, 0).chordTone);
  });
});
