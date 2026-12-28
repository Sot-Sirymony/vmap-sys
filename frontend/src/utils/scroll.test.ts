import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollToPart, wantsLessMotion } from './scroll';

const sources = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** V116 (FR-116-25): the page moves smoothly only for a person who did not ask for less motion. */
describe('scrollToPart', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion;
  });
  const device = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));
  const scrolled = () => {
    const scrollIntoView = vi.fn();
    scrollToPart({ scrollIntoView } as unknown as Element);
    return scrollIntoView.mock.calls[0][0];
  };

  it('is smooth, and at once with less motion on the device or in Appearance', () => {
    device(false);
    expect(scrolled()).toEqual({ behavior: 'smooth', block: 'start' });
    device(true);
    expect(scrolled()).toEqual({ behavior: 'auto', block: 'start' });
    device(false);
    document.documentElement.dataset.motion = 'reduced';
    expect(wantsLessMotion()).toBe(true);
    expect(scrolled()).toEqual({ behavior: 'auto', block: 'start' });
  });

  it('does nothing without an element', () => {
    expect(() => scrollToPart(null)).not.toThrow();
  });

  it('is the only way to move smoothly, beside the calendar, which asks the same', () => {
    const own = Object.entries(sources)
      .filter(([path, text]) => !path.includes('.test.') && /behavior: ?[^,}\n]*'smooth'/.test(text)).map(([path]) => path.split('/').pop());
    expect(own.sort()).toEqual(['scroll.ts', 'useCalendar.ts']);
  });
});
