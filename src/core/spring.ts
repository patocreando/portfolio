/**
 * Critically damped spring: the fastest approach to a target with no overshoot.
 * Solved exactly rather than integrated step by step, so it can't blow up on a slow frame.
 */
export class Spring {
  value = 0;
  velocity = 0;

  constructor(private readonly frequency: number) {}

  update(target: number, dt: number): number {
    const w = this.frequency;
    const offset = this.value - target;
    const drive = this.velocity + w * offset;
    const decay = Math.exp(-w * dt);
    this.value = target + (offset + drive * dt) * decay;
    this.velocity = (this.velocity - w * drive * dt) * decay;
    return this.value;
  }
}
