/**
 * Lowers the drawing resolution when frames arrive late. It judges each change by its result:
 * if fewer pixels don't make frames come faster, pixels weren't the problem (a phone saving
 * battery holds every page to 30 fps) and the sharper picture comes back.
 */
export class AdaptiveResolution {
  scale = 1;
  private elapsed = 0;
  private frames = 0;
  private lateInARow = 0;
  private warmUp = 3;
  /** Frame time at which lowering the resolution was found not to help. */
  private settledAt = 0;
  private before: { scale: number; frameTime: number } | null = null;

  constructor(
    private readonly lateAfter = 1 / 45,
    private readonly lowest = 0.5,
  ) {}

  /** Feed it every frame's duration in seconds. Returns true when `scale` has changed. */
  update(dt: number): boolean {
    dt = Math.min(dt, 1); // one long pause counts as one late second, and it takes two in a row to act
    // the first seconds go into compiling shaders and say nothing about the pixels
    if (this.warmUp > 0) {
      this.warmUp -= dt;
      return false;
    }
    this.elapsed += dt;
    this.frames++;
    if (this.elapsed < 1) return false;
    const frameTime = this.elapsed / this.frames;
    this.elapsed = this.frames = 0;

    // try again only if things get clearly worse than when it gave up, as in a heavier chapter
    if (this.settledAt && frameTime < this.settledAt * 1.3) return false;
    this.settledAt = 0;

    if (this.before) {
      const helped = frameTime < this.before.frameTime * 0.93;
      const { scale } = this.before;
      this.before = null;
      if (!helped) {
        this.settledAt = frameTime;
        this.scale = scale;
        return true;
      }
    }

    this.lateInARow = frameTime > this.lateAfter ? this.lateInARow + 1 : 0;
    if (this.lateInARow < 2 || this.scale <= this.lowest) return false;
    this.lateInARow = 1;
    this.before = { scale: this.scale, frameTime };
    this.scale = Math.max(this.lowest, this.scale * 0.79);
    return true;
  }
}
