import { Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGFormat } from 'three';

/** Repeatable 0 to 1 sequence, so the universe is the same on every load. */
export const sequence = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const SIZE = 64;

/** Cloudy noise on a cube that repeats without a seam, values 0 to 1. `cells` is how many lumps fit across. */
function clouds(seed: number, cells: number, octaves: number) {
  const out = new Float32Array(SIZE ** 3);
  const next = sequence(seed);
  let share = 0.5;
  for (let octave = 0; octave < octaves; octave++, cells *= 2, share /= 2) {
    const lattice = Float32Array.from({ length: cells ** 3 }, next);
    // the eased position within the lattice is the same along the three axes: work it out once
    const steps = Array.from({ length: SIZE }, (_, i) => {
      const at = (i / SIZE) * cells;
      const low = Math.floor(at);
      const t = at - low;
      return { low, high: (low + 1) % cells, t: t * t * t * (t * (t * 6 - 15) + 10) };
    });
    let k = 0;
    for (const z of steps) {
      for (const y of steps) {
        const rows = [
          (z.low * cells + y.low) * cells, (z.low * cells + y.high) * cells,
          (z.high * cells + y.low) * cells, (z.high * cells + y.high) * cells,
        ] as const;
        for (const x of steps) {
          const along = (row: number) => lattice[row + x.low]! + (lattice[row + x.high]! - lattice[row + x.low]!) * x.t;
          const [a, b, c, d] = [along(rows[0]), along(rows[1]), along(rows[2]), along(rows[3])];
          const near = a + (b - a) * y.t;
          const far = c + (d - c) * y.t;
          out[k++]! += share * (near + (far - near) * z.t);
        }
      }
    }
  }
  return out;
}

export interface NoiseVolume {
  texture: Data3DTexture;
  /** The first channel, read at a point where 1 is once across the cube. */
  read(x: number, y: number, z: number): number;
}

/** Two independent clouds, broad in red and finer in green, ready for shaders to read. */
export function createNoise(): NoiseVolume {
  const broad = clouds(3, 4, 4);
  const fine = clouds(17, 8, 3);
  const data = new Uint8Array(SIZE ** 3 * 2);
  for (let i = 0; i < broad.length; i++) {
    data[i * 2] = broad[i]! * 255;
    data[i * 2 + 1] = fine[i]! * 255;
  }
  const texture = new Data3DTexture(data, SIZE, SIZE, SIZE);
  texture.format = RGFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const cell = (n: number) => Math.floor((n - Math.floor(n)) * SIZE) % SIZE;
  return { texture, read: (x, y, z) => broad[(cell(z) * SIZE + cell(y)) * SIZE + cell(x)]! };
}
