import { createEngine } from './engine';
import { mixAt } from './mix';

/** The sound and its button. Nothing is created until the reader asks for sound (autoplay rules). */
export function createSound(button: HTMLButtonElement, borders: readonly number[]) {
  let engine: ReturnType<typeof createEngine<AudioContext>> | null = null;
  let on = false;
  let held = false;
  let silence = 0;
  let chapter = -1;
  let lastPulse = 0;

  /** Runs only what should run: nothing in a hidden tab, nor once the sound has faded out. */
  const settle = () => {
    if (!engine) return;
    if (on && !held && !document.hidden) void engine.context.resume();
    else void engine.context.suspend();
  };

  const set = (next: boolean) => {
    if (next && !engine) {
      let context: AudioContext | null = null;
      try {
        context = new AudioContext();
        engine = createEngine(context);
      } catch (error) {
        void context?.close();
        console.warn('This browser cannot make sound.', error);
        button.hidden = true;
        return;
      }
    }
    on = next;
    // the label says what it is, aria-pressed says its state: never change both, or a screen reader hears nonsense
    button.setAttribute('aria-pressed', String(on));
    try {
      localStorage.setItem('sound', on ? 'on' : 'off');
    } catch {
      // private mode: the choice just isn't remembered
    }
    engine?.fade(on && !held);
    clearTimeout(silence);
    if (on) settle();
    else silence = window.setTimeout(settle, 600); // once it has faded out
  };

  button.addEventListener('click', () => set(!on));
  document.addEventListener('visibilitychange', settle);

  return {
    set,
    /** The reader's last choice, if any. */
    remembered: () => {
      try {
        return localStorage.getItem('sound');
      } catch {
        return null;
      }
    },
    /** While the story stands still (reduced motion) nothing keeps the mix moving, so it rests in silence. */
    hold(still: boolean) {
      if (still === held) return; // called every frame: act only on a change
      held = still;
      engine?.fade(on && !held);
      clearTimeout(silence);
      if (held) silence = window.setTimeout(settle, 600); // let the fade finish, or it ends in a click
      else settle();
    },
    update(s: number, speed: number) {
      // Hysteresis: a chapter counts as entered 0.08 past its border and as left 0.08 before it,
      // or a hand resting on the wheel right at the border would ring and ring. Tracked even in silence,
      // so turning the sound on later does not ring for chapters passed long ago.
      if (chapter === -1) chapter = Math.max(borders.findLastIndex((from) => s >= from), 0);
      let entered = false;
      while (chapter + 1 < borders.length && s >= borders[chapter + 1]! + 0.08) (chapter++, (entered = true));
      while (chapter > 0 && s < borders[chapter]! - 0.08) chapter--;
      if (!on || held || !engine) return;
      engine.update(mixAt(s, speed));
      const t = engine.context.currentTime;
      if (entered && t - lastPulse > 0.25) {
        engine.pulse(chapter);
        lastPulse = t;
      }
    },
  };
}
