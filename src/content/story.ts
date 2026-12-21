/**
 * The film, as data. Everything on screen is a function of one number, the story position `s`,
 * measured in camera keys: key 0 is at s = 0, key 1 at s = 1, and so on.
 * Change this file to change the journey; the engine reads it and nothing else.
 */

type Point = readonly [x: number, y: number, z: number];
type Rgb = readonly [r: number, g: number, b: number];

/** How the picture is developed in one chapter. Chapters blend into each other where they meet. */
export interface Film {
  exposure: number;
  /** Share of light that spreads into a halo, 0 to 1. */
  bloom: number;
  /** Horizontal flares on the brightest lights. */
  streak: number;
  vignette: number;
  grain: number;
  /** Width of the lens opening in metres. 0 keeps everything sharp; the focus is always what the camera looks at. */
  aperture: number;
  /** Colour of the sky and of the haze, linear. */
  sky: Rgb;
  /** How thick the haze is. */
  haze: number;
  /** The one saturated colour of the chapter: lights and accents. */
  accent: Rgb;
}

export interface Key {
  at: Point;
  look: Point;
  /** Vertical field of view in degrees, for a 16:10 screen. Narrower screens widen it. */
  fov: number;
  roll?: number;
}

/** A line of text, on stage from `from` to `to`. */
export interface Line {
  from: number;
  to: number;
}

export interface Chapter {
  /** The id of its <section> in index.html. */
  id: string;
  from: number;
  to: number;
  /** Where the camera stands for this chapter when there is no journey (reduced motion, links). */
  rest: number;
  film: Film;
  lines: readonly Line[];
}

/**
 * One take per stretch of camera that shares a coordinate system. Add a second take only when two
 * worlds cannot share their metres, and hide the cut behind a veil (see `veils`).
 */
export interface Take {
  /** Story position at which it takes over from the one before. */
  from: number;
  /** Story position of its first key. */
  first: number;
  keys: readonly Key[];
}

export const keys: readonly Key[] = [
  // arrival: far and high
  { at: [0, 14, 42], look: [0, 4, 0], fov: 36 },
  { at: [0, 6, 22], look: [0, 2, 0], fov: 40 },
  // the first object, close
  { at: [4, 2.2, 7], look: [0, 1.6, 0], fov: 42 },
  { at: [6, 1.4, -4], look: [0, 1.4, -8], fov: 44, roll: -4 },
  // the corridor
  { at: [0, 1.6, -18], look: [0, 1.6, -40], fov: 50 },
  { at: [0, 1.8, -46], look: [0, 2.4, -70], fov: 56, roll: 6 },
  // the end: pull back and look at everything
  { at: [0, 8, -64], look: [0, 4, -90], fov: 44 },
  { at: [0, 22, -40], look: [0, 0, -90], fov: 38 },
];

export const takes: readonly Take[] = [{ from: -Infinity, first: 0, keys }];

/** Flashes of light that can cover a change of take. Empty: this journey never cuts. */
export const veils: readonly { at: number; colour: Rgb }[] = [];

const film = (changes: Partial<Film> = {}): Film => ({
  exposure: 1.05,
  bloom: 0.1,
  streak: 0,
  vignette: 0.35,
  grain: 0.03,
  aperture: 0,
  sky: [0.004, 0.005, 0.008],
  haze: 0.016,
  accent: [0.72, 0.78, 1], // #b7c8ff
  ...changes,
});

export const chapters: readonly Chapter[] = [
  { id: 'arrival', from: 0, to: 2, rest: 0.2, film: film(), lines: [{ from: -9, to: 1.2 }] },
  {
    id: 'object', from: 2, to: 4, rest: 2.3,
    film: film({ aperture: 0.05, bloom: 0.14, accent: [0.54, 0.63, 1] }), // #8aa0ff
    lines: [{ from: 2.1, to: 2.9 }, { from: 3.1, to: 3.9 }],
  },
  {
    id: 'corridor', from: 4, to: 6, rest: 4.4,
    film: film({ streak: 0.55, vignette: 0.45, haze: 0.024, accent: [0.72, 0.78, 1] }),
    lines: [{ from: 4.3, to: 5.4 }],
  },
  {
    id: 'end', from: 6, to: 7, rest: 7,
    film: film({ exposure: 1.12, bloom: 0.15, haze: 0.01, accent: [0.54, 0.63, 1] }),
    lines: [{ from: 6.4, to: 99 }],
  },
];

export const END = chapters.at(-1)!.to;
