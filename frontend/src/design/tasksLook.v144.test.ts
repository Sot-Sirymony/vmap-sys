import { describe, expect, it } from 'vitest';
import { statusTones, tasksLook, type Mode, type StatusFamily } from './tokens';

/** V144 (NFR-144-04): the Tasks page's own colours are easy to read, the column heads included. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const WORK: StatusFamily[] = ['idle', 'moving', 'waiting', 'blocked', 'done', 'held'];

describe('the colours of the Tasks page (V144)', () => {
  it.each(['light', 'dark'] as Mode[])('%s: words and buttons are easy to read', (mode) => {
    const look = tasksLook[mode];
    for (const ground of [look.canvas, look.column, look.surface]) {
      expect(contrast(look.text, ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.primary, ground)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(look.primaryContrast, look.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['light', 'dark'] as Mode[])('%s: each column icon and count stand out', (mode) => {
    for (const family of WORK) {
      const { fg, bg } = statusTones[mode][family];
      expect(contrast(fg, tasksLook[mode].column), `${family} icon`).toBeGreaterThanOrEqual(3);
      expect(contrast(fg, bg), `${family} count`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
