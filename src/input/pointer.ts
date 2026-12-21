import { Spring } from '../core/spring';

/** Pointer position from -1 to 1, smoothed. Touch is ignored: there a drag means scroll. */
export function createPointer() {
  const x = new Spring(4);
  const y = new Spring(4);
  let targetX = 0;
  let targetY = 0;

  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      targetX = (e.clientX / innerWidth) * 2 - 1;
      targetY = 1 - (e.clientY / innerHeight) * 2;
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    targetX = targetY = 0;
  });

  return { x, y, update: (dt: number) => void (x.update(targetX, dt), y.update(targetY, dt)) };
}
