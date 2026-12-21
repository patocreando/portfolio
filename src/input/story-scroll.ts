import type { Chapter } from '../content/story';
import { damp } from '../core/math';
import { createScrollMap, type Anchor } from '../core/scroll-map';

/** How quickly the camera catches up with the scrollbar. Higher is tighter, lower is heavier. */
const FOLLOW = 3.6;

/**
 * Reads the page's own scroll and turns it into a story position. It never intercepts the
 * wheel: keyboard, touch, scrollbar, anchors and screen readers keep working as they should.
 */
export function createStoryScroll(chapters: readonly Chapter[], sections: readonly HTMLElement[]) {
  let anchors: Anchor[] = [];
  let toStory = (_y: number) => 0;

  const measure = () => {
    anchors = chapters.map(({ from }, i) => ({ y: Math.round(sections[i]!.getBoundingClientRect().top + scrollY), s: from }));
    // in a short plain page the bottom can come before the last chapter's top: keep the anchors in order
    const bottom = Math.max(document.documentElement.scrollHeight - innerHeight, anchors.at(-1)!.y + 1);
    anchors.push({ y: bottom, s: chapters.at(-1)!.to });
    toStory = createScrollMap(anchors);
  };
  const goTo = (s: number, behavior: ScrollBehavior = 'instant') => {
    const toPixels = createScrollMap(anchors.map(({ y, s }) => ({ y: s, s: y })));
    window.scrollTo({ top: toPixels(s), behavior });
  };
  measure();

  /**
   * Rotating a phone changes every chapter's height but not the scroll offset, which would
   * throw the reader into another chapter. Keep their place in the story, not in pixels.
   */
  let enabled = true;
  const remeasure = () => {
    if (!enabled) return;
    const tops = () => anchors.slice(0, -1).map(({ y }) => y).join();
    const before = tops();
    measure();
    // A phone's address bar sliding away moves no chapter: never fight the finger over that.
    if (tops() !== before) goTo(scroll.target);
  };
  const observer = new ResizeObserver(remeasure);
  observer.observe(document.body);
  addEventListener('resize', remeasure);
  // keep `target` fresh even when no frame runs (plain page after a lost context), or a resize would jump to an old place
  const follow = () => (scroll.target = toStory(scrollY));
  addEventListener('scroll', follow, { passive: true });

  const scroll = {
    remeasure,
    /** Where the scrollbar is. */
    target: toStory(scrollY),
    /** Where the camera is: the same, a moment later. */
    s: toStory(scrollY),
    update(dt: number) {
      scroll.target = toStory(scrollY);
      scroll.s = damp(scroll.s, scroll.target, FOLLOW, dt);
    },
    /** Straight to a point of the story. */
    goTo(s: number) {
      goTo(s);
      scroll.settle();
    },
    /** To a point of the story, seeing what lies between. */
    travel: (s: number) => goTo(s, 'smooth'),
    /** Skip the catching up, e.g. when the browser restores the scroll after a reload. */
    settle() {
      scroll.s = scroll.target = toStory(scrollY);
    },
    /** Stops following the page for good: after giving up on the 3D the plain page scrolls on its own. */
    dispose() {
      enabled = false;
      observer.disconnect();
      removeEventListener('resize', remeasure);
      removeEventListener('scroll', follow);
    },
  };
  return scroll;
}
