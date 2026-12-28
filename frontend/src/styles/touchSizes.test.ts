import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOUCH_QUERY } from '../hooks/useScreenSize';

const root = path.resolve(process.cwd(), 'src');
const files = (readdirSync(root, { recursive: true }) as string[]).filter((name) => name.endsWith('.css'));

/** The parts of a style sheet under one media query: what it asks for, and what is in it. */
function mediaBlocks(css: string) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...text.matchAll(/@media\s*([^{]*)\{/g)].map((match) => {
    let depth = 1;
    let at = match.index + match[0].length;
    const start = at;
    while (depth > 0 && at < text.length) {
      if (text[at] === '{') depth += 1;
      if (text[at] === '}') depth -= 1;
      at += 1;
    }
    return { query: match[1].trim(), body: text.slice(start, at - 1) };
  });
}

/** V116 (FR-116-23, D-116-3): a size for fingers follows the finger, never the width of the screen alone. */
describe('sizes for fingers', () => {
  it('stand under the touch rule in every style sheet', () => {
    const wrong = files.flatMap((name) => mediaBlocks(readFileSync(path.join(root, name), 'utf8'))
      .filter(({ query }) => query.includes('max-width: 599.95px') && !query.includes('pointer: coarse'))
      .flatMap(({ body }) => [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, , rules]) => /(?:^|[;\s])(?:min-)?(?:height|width)\s*:\s*44px/.test(rules))
        .map(([, selector]) => `${name}: ${selector.trim().split('\n')[0]}`)));
    expect(wrong).toEqual([]);
  });

  it('use the same rule as the code', () => {
    const plain = (query: string) => query.replace(/\s/g, '');
    const used = files.flatMap((name) => mediaBlocks(readFileSync(path.join(root, name), 'utf8')).map(({ query }) => plain(query)));
    expect(used).toContain(plain(TOUCH_QUERY));
  });
});
