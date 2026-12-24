import { vi } from 'vitest';

/** Pretends the window is this wide (and touched or not), with reduced motion so numbers show at once. */
export function stubScreen(width: number, { touch = true }: { touch?: boolean } = {}) {
  const part = (query: string) => {
    if (query.includes('prefers-reduced-motion')) return true;
    if (query.includes('pointer: coarse')) return touch;
    const max = /max-width:\s*([\d.]+)px/.exec(query);
    const min = /min-width:\s*([\d.]+)px/.exec(query);
    if (!max && !min) return false;
    return (!max || width <= Number(max[1])) && (!min || width >= Number(min[1]));
  };
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.split(',').some(part),
    media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
}
