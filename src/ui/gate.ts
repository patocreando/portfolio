/** The door: how much is left to load and, when nothing is, the choice between sound and silence. */
export function createGate(root: HTMLElement) {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const progress = find('[data-progress]');
  const waiting = find('[data-waiting]');
  const ready = find('[data-ready]');
  const behind = [...document.querySelectorAll<HTMLElement>('main, .hud')];

  root.hidden = false;
  root.focus({ preventScroll: true });
  document.documentElement.classList.add('gated');
  for (const element of behind) element.inert = true;

  const remove = () => {
    document.documentElement.classList.remove('gated');
    for (const element of behind) element.inert = false;
  };

  return {
    progress(share: number) {
      const whole = String(Math.floor(share * 100));
      progress.textContent = `${whole}%`;
      progress.setAttribute('aria-valuenow', whole);
    },
    /** Resolves with whether the reader wants sound. Call it when everything is loaded. */
    choice: () =>
      new Promise<boolean>((resolve) => {
        waiting.hidden = true;
        ready.hidden = false;
        ready.addEventListener('click', (event) => {
          const button = (event.target as Element).closest('button');
          if (!button) return;
          remove();
          document.querySelector('main')!.focus({ preventScroll: true });
          root.inert = true;
          root.classList.add('opened');
          setTimeout(() => (root.hidden = true), 1600); // once it has faded out
          resolve(button.value === 'sound');
        });
        ready.querySelector('button')!.focus({ preventScroll: true });
      }),
    /** Gives up and lets the plain page through. */
    abandon() {
      remove();
      root.hidden = true;
    },
  };
}
