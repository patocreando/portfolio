/**
 * A smooth curve through one value per key, with the keys at 0, 1, 2…
 *
 * Monotone cubic (Fritsch-Carlson): between two keys it never leaves the range those keys span.
 * An ordinary spline overshoots, and here that would be fatal: a camera closing in on a point
 * from a million times farther away cannot afford to miss it by one per cent.
 */
export class Track {
  private readonly slopes: readonly number[];

  constructor(private readonly values: readonly number[]) {
    if (!values.length) throw new Error('A track needs at least one value');
    this.slopes = values.map((value, i) => {
      if (i === 0 || i === values.length - 1) return 0; // both ends come to rest
      const before = value - values[i - 1]!;
      const after = values[i + 1]! - value;
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    });
  }

  at(s: number): number {
    const last = this.values.length - 1;
    if (s <= 0) return this.values[0]!;
    if (s >= last) return this.values[last]!;
    const i = Math.floor(s);
    const t = s - i;
    const [a, b] = [this.values[i]!, this.values[i + 1]!];
    const rise = t * t * (3 - 2 * t);
    return a + (b - a) * rise + this.slopes[i]! * t * (1 - t) * (1 - t) - this.slopes[i + 1]! * t * t * (1 - t);
  }
}
