import { expect, it } from 'vitest';
import { createScrollMap } from './scroll-map';

const map = createScrollMap([
  { y: 0, s: 0 },
  { y: 1000, s: 3 },
  { y: 1500, s: 5 },
]);

it('hits every anchor exactly', () => {
  expect([0, 1000, 1500].map(map)).toEqual([0, 3, 5]);
});

it('goes straight between anchors, at each stretch\'s own pace', () => {
  expect(map(500)).toBe(1.5);
  expect(map(1250)).toBe(4);
});

it('stays inside the story when the page rubber-bands', () => {
  expect(map(-80)).toBe(0);
  expect(map(9999)).toBe(5);
});

it('survives two anchors at the same height', () => {
  const squashed = createScrollMap([{ y: 0, s: 0 }, { y: 0, s: 2 }, { y: 100, s: 4 }]);
  expect(squashed(50)).toBe(3);
});
