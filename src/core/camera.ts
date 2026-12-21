import type { Vector3 } from 'three';
import type { Chapter, Film, Key, Take } from '../content/story';
import { lerp, smoothstep } from './math';
import { Track } from './track';

export interface Shot {
  position: Vector3;
  target: Vector3;
  fov: number;
  roll: number;
}

/** Where the camera is at each point of the story. Between two keys it never strays outside them. */
export function createCameraPath(keys: readonly Key[]) {
  const axes = (pick: (key: Key) => readonly number[]) => [0, 1, 2].map((i) => new Track(keys.map((key) => pick(key)[i]!)));
  const [x, y, z] = axes((key) => key.at) as [Track, Track, Track];
  const [tx, ty, tz] = axes((key) => key.look) as [Track, Track, Track];
  const fov = new Track(keys.map((key) => key.fov));
  const roll = new Track(keys.map((key) => key.roll ?? 0));
  return (s: number, out: Shot) => {
    out.position.set(x.at(s), y.at(s), z.at(s));
    out.target.set(tx.at(s), ty.at(s), tz.at(s));
    out.fov = fov.at(s);
    out.roll = roll.at(s);
  };
}

/** The whole film: the camera of whichever take is running. */
export function createJourney(takes: readonly Take[]) {
  const paths = takes.map(({ keys }) => createCameraPath(keys));
  return (s: number, out: Shot) => {
    const now = Math.max(takes.findLastIndex(({ from }) => s >= from), 0);
    paths[now]!(s - takes[now]!.first, out);
  };
}

export const chapterAt = (chapters: readonly Chapter[], s: number) => chapters.findLast(({ from }) => s >= from) ?? chapters[0]!;

/** How the picture is developed at `s`: each chapter its own way, blending over ±0.4 round each border. */
export function createFilm(chapters: readonly Chapter[]) {
  const first = chapters[0]!.film;
  const keys = Object.keys(first) as (keyof Film)[];
  // one object reused every frame: no garbage at 120 fps
  const out: Record<keyof Film, number | number[]> = { ...first, sky: [...first.sky], accent: [...first.accent] };
  return (s: number): Film => {
    for (const key of keys) {
      const value = first[key];
      if (typeof value === 'number') out[key] = value;
      else (out[key] as number[]).splice(0, 3, ...value);
    }
    for (const { from, film } of chapters.slice(1)) {
      const t = smoothstep(from - 0.4, from + 0.4, s);
      if (t === 0) break; // chapters are in order: the rest are further on
      for (const key of keys) {
        const next = film[key];
        const now = out[key];
        if (typeof next === 'number') out[key] = lerp(now as number, next, t);
        else (now as number[]).forEach((v, i, all) => (all[i] = lerp(v, next[i]!, t)));
      }
    }
    return out as unknown as Film;
  };
}

/** Without a journey there is one still picture per line of text: which line, and where the camera stands for it. */
export function stillAt(chapters: readonly Chapter[], s: number) {
  const chapter = chapterAt(chapters, s);
  const index = Math.max(chapter.lines.findLastIndex(({ from }) => s >= from), 0);
  const { from, to } = chapter.lines[index]!;
  return { chapter, index, s: index === 0 ? chapter.rest : Math.min((from + to) / 2, chapter.to) };
}
