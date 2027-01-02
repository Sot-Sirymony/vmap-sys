import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assistantTokens } from './tokens';

const css = readFileSync(resolve(process.cwd(), 'src/components/ai/chat/assistant-panel.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function block(selector: string): Record<string, string> {
  const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((match) => match[1].trim() === selector);
  return Object.fromEntries([...(found?.[2] ?? '').matchAll(/--assistant-([a-z-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const light = block(':root');
const MARKS = {
  light,
  dark: { ...light, ...block(':root[data-theme="dark"]') },
  lightHighContrast: { ...light, ...block(':root[data-contrast="high"]') },
  darkHighContrast: { ...light, ...block(':root[data-theme="dark"][data-contrast="high"]') },
};

describe("the assistant's design values (V132, 6.8)", () => {
  it('are the same in the tokens and the stylesheet', () => {
    expect(light).toEqual(expect.objectContaining({
      width: assistantTokens.width, 'width-wide': assistantTokens.wideWidth, inset: assistantTokens.inset,
      'panel-radius': assistantTokens.panelRadius, 'card-radius': assistantTokens.cardRadius,
    }));
  });

  it.each(Object.entries(assistantTokens.mark))('%s: the icon has its colours and reads on both ends of the gradient', (mode, mark) => {
    const shown = MARKS[mode as keyof typeof MARKS];
    expect({ from: shown['mark-from'], to: shown['mark-to'], ink: shown['mark-ink'] }).toEqual(mark);
    for (const ground of [mark.from, mark.to]) {
      const [high, low] = [luminance(mark.ink), luminance(ground)].sort((a, b) => b - a);
      expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(3);
    }
  });
});
