import { clamp, lerp } from './math';

/** "When the page is scrolled to `y`, the camera is at story position `s`." */
export interface Anchor {
  y: number;
  s: number;
}

/**
 * Translates pixels into story position, going straight from anchor to anchor.
 * Because anchors are measured from the real layout, a chapter's text can grow or
 * shrink without anyone retouching the camera.
 */
export function createScrollMap(anchors: readonly Anchor[]): (y: number) => number {
  const points = [...anchors].sort((a, b) => a.y - b.y || a.s - b.s);
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) throw new Error('createScrollMap needs at least one anchor');

  return (y) => {
    if (y <= first.y) return first.s;
    if (y >= last.y) return last.s;
    const next = points.findIndex((p) => p.y > y);
    const a = points[next - 1]!;
    const b = points[next]!;
    return lerp(a.s, b.s, clamp((y - a.y) / (b.y - a.y), 0, 1));
  };
}
