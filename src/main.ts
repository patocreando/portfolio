import './style.css';
import { Vector2 } from 'three';
import { createSound } from './audio/sound';
import { chapters } from './content/story';
import { chapterAt, createFilm, stillAt } from './core/camera';
import { smoothstep } from './core/math';
import { createPointer } from './input/pointer';
import { createStoryScroll } from './input/story-scroll';
import { createStage, type Stage } from './stage';
import { createGate } from './ui/gate';

const root = document.documentElement;
const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const canvas = find<HTMLCanvasElement>('#stage');
let givenUp = false;
let gate: ReturnType<typeof createGate> | null = null;
/** What has to be undone if the 3D is given up. */
const cleanup: (() => void)[] = [];

try {
  const stage = createStage(canvas);
  cleanup.push(stage.dispose); // gives the GPU context back
  start(stage);
} catch (error) {
  giveUp(error);
}

/** Never fatal: without the stage the page is an ordinary document, and it reads fine. */
function giveUp(error: unknown) {
  if (givenUp) return;
  givenUp = true;
  gate?.abandon();
  root.classList.remove('staged');
  for (const undo of cleanup.splice(0)) undo();
  console.warn('Could not start the 3D, showing the plain page.', error);
}

function start(stage: Stage) {
  const sections = chapters.map(({ id, from, to }) => {
    const section = document.getElementById(id);
    if (!section) throw new Error(`index.html has no <section id="${id}">`);
    section.style.setProperty('--keys', String(to - from));
    section.tabIndex = -1;
    return section;
  });
  // every timing in story.ts needs its .line in the page, and the other way round: fail loudly, not silently
  const lines = chapters.flatMap((chapter, i) => {
    const elements = sections[i]!.querySelectorAll<HTMLElement>('.line');
    if (elements.length !== chapter.lines.length) throw new Error(`"${chapter.id}" has ${elements.length} lines and ${chapter.lines.length} timings`);
    return chapter.lines.map((timing, k) => ({ element: elements[k]!, chapter, index: k, ...timing }));
  });

  history.scrollRestoration = 'manual';
  root.classList.add('staged');
  gate = createGate(find('.gate'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scroll = createStoryScroll(chapters, sections);
  // the plain page opens at the chapter the reader was in, and stops being driven
  cleanup.push(() => {
    const i = chapters.indexOf(chapterAt(chapters, scroll.target));
    scroll.dispose();
    sections[i]?.scrollIntoView({ block: 'start' });
  });
  const pointer = createPointer();
  const filmAt = createFilm(chapters);
  const soundButton = find<HTMLButtonElement>('.hud .sound');
  const sound = createSound(soundButton, chapters.map(({ from }) => from));
  let ready = false;

  // a link to #chapter opens the film at that chapter
  const begin = () => scroll.goTo(chapters.find(({ id }) => id === location.hash.slice(1))?.rest ?? 0);
  begin();
  addEventListener('load', () => ready || begin());
  find('h1 a').addEventListener('click', (event) => {
    if (!root.classList.contains('staged')) return;
    event.preventDefault();
    if (reducedMotion.matches) scroll.goTo(0);
    else scroll.travel(0);
  });
  // tabbing to a link that is not on stage yet takes the camera to it, or it would be focused while invisible
  sections.forEach((section, i) =>
    section.addEventListener('focusin', ({ target }) => {
      if (root.classList.contains('staged') && (target as Element).matches('a') && !(target as Element).closest('.live')) scroll.goTo(chapters[i]!.rest);
    }),
  );

  stage
    .open((share) => gate!.progress(share))
    .then(() => {
      ready = true;
      scroll.settle();
      return gate!.choice();
    })
    .then((withSound) => {
      soundButton.hidden = false;
      if (withSound) sound.set(true);
    })
    .catch(giveUp);

  // The GPU can take the context away at any time (sleep, driver reset) and may give it back.
  // The plain page is much shorter, so the browser may clamp the scroll: remember where the story was,
  // and go back there on restore unless the reader has scrolled the plain page meanwhile.
  let away: { s: number; y: number } | null = null;
  const setStaged = (on: boolean) => {
    if (givenUp || root.classList.contains('staged') === on) return;
    const s = on && away && Math.abs(scrollY - away.y) < 2 ? away.s : scroll.target;
    root.classList.toggle('staged', on);
    scroll.remeasure();
    if (on) scroll.goTo(s);
    away = on ? null : { s, y: scrollY };
  };
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // tells the browser we want it back
    setStaged(false);
  });
  canvas.addEventListener('webglcontextrestored', () => setStaged(true));

  let before = performance.now();
  document.addEventListener('visibilitychange', () => (before = performance.now()));
  let time = 0;
  let lastS = scroll.s;
  const lean = new Vector2();

  const frame = (now: number) => {
    if (givenUp) return;
    requestAnimationFrame(frame);
    // a computer waking up would otherwise deliver one enormous step
    const elapsed = Math.max(now - before, 0) / 1000;
    const dt = Math.min(elapsed, 0.1);
    before = now;
    if (!ready || !root.classList.contains('staged')) return;
    try {
      draw(now, elapsed, dt);
    } catch (error) {
      giveUp(error); // a shader or framebuffer that fails once fails every frame: show the page instead of a frozen picture
    }
  };

  const draw = (now: number, elapsed: number, dt: number) => {
    const still = reducedMotion.matches;
    if (!still) time += dt;
    stage.fit(elapsed);
    scroll.update(dt);
    pointer.update(dt);
    // reduced motion: no journey, one still picture per line of text
    const picture = still ? stillAt(chapters, scroll.target) : null;
    const s = picture?.s ?? scroll.s;
    for (const { element, chapter, index, from, to } of lines) {
      const presence = picture ? Number(chapter === picture.chapter && index === picture.index) : smoothstep(from, from + 0.22, s) * (1 - smoothstep(to - 0.22, to, s));
      element.style.setProperty('--presence', presence.toFixed(3));
      element.style.setProperty('--way', s > (from + to) / 2 ? '-1' : '1');
      element.classList.toggle('live', presence > 0.5);
    }
    sound.hold(still);
    sound.update(s, dt > 0 ? (s - lastS) / dt : 0);
    lastS = s;
    stage.render({
      s, time, dt,
      pointer: lean.set(pointer.x.value, pointer.y.value),
      lean: still ? 0 : 1,
      film: filmAt(s),
      grainFrame: still ? 0 : Math.floor(now / 42) % 512,
    });
  };
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) {
    // for screenshots and checks: __at(3.5) jumps to a point of the story; wait for __state().s to settle before measuring
    Object.assign(window, {
      __at: (s: number) => scroll.goTo(s),
      __state: () => ({ s: scroll.s, ready, scale: stage.scale(), info: { ...stage.renderer.info.render } }),
    });
  }
}
