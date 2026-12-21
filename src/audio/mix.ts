import { clamp, smoothstep } from '../core/math';

/** Gains from 0 to 1 and tones in Hz. The whole sound of the film at one point. */
export interface Mix {
  /** A drone so deep it is felt more than heard. */
  deep: number;
  /** A wide open chord. */
  chord: number;
  /** How far the chord's low-pass is open: closed is distant, open is arrival. */
  chordTone: number;
  /** Air rushing past when the camera moves fast. */
  rush: number;
  rushTone: number;
}

/** Rises from a to b and later falls from c to d. */
export const span = (a: number, b: number, c: number, d: number, s: number) => smoothstep(a, b, s) * (1 - smoothstep(c, d, s));

/**
 * The sound as a pure function of the story, with no memory, so it is the same on the way back.
 * `speed` is how many story keys the camera covers per second.
 * Shape the tone like a film score: closed, then open only at the moments that earn it.
 */
export function mixAt(s: number, speed: number): Mix {
  const pace = clamp(Math.abs(speed) / 1.5, 0, 1);
  return {
    deep: 0.55 + 0.2 * span(3.8, 4.4, 5.6, 6.2, s),
    chord: 0.25 + 0.5 * span(1.6, 2.4, 3.6, 4.2, s) + 0.6 * smoothstep(6, 6.8, s),
    // closed far away, half open at the object, shut in the corridor, wide open at the end
    chordTone: 380 + 1400 * span(1.8, 2.6, 3.6, 4.2, s) + 9000 * smoothstep(6.1, 7, s),
    rush: 0.45 * pace ** 1.5,
    rushTone: 220 + 1400 * pace,
  };
}
