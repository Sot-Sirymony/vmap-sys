import { describe, expect, it } from 'vitest';
import { looksLikeOtherLanguage } from '../../utils/khmerText';
import { findLines, interfaceTextLines, placeholderFaults, placeholdersOf } from './interfaceTexts';

const change = (sourceText: string, text: string) => ({ id: 1, language: 'km' as const, sourceText, text, updatedAt: '' });

describe('interface texts (V119)', () => {
  const lines = interfaceTextLines('km', [change('Today', 'Today'), change('Quite new text', 'ថ្មី')]);

  it('FR-119-27: knows what was changed and what has no Khmer yet', () => {
    expect(lines.find((line) => line.source === 'Today')).toMatchObject({ shown: 'Today', missing: true });
    expect(findLines(lines, 'changed', '').map((line) => line.source)).toEqual(['Quite new text', 'Today']);
    expect(findLines(lines, 'missing', '').some((line) => line.source === 'Today')).toBe(true);
    expect(findLines(lines, 'missing', '').some((line) => line.source === 'Quite new text')).toBe(false);
    // The text saved a moment ago stays, with its Undo.
    expect(findLines(lines, 'missing', '', 'Quite new text').some((line) => line.source === 'Quite new text')).toBe(true);
    expect(interfaceTextLines('en', []).every((line) => !line.missing)).toBe(true);
  });

  it('FR-119-28: short texts and pieces come last, and an exact match comes first', () => {
    const order = findLines(lines, 'all', '');
    const firstPiece = order.findIndex((line) => line.fragment);
    expect(firstPiece).toBeGreaterThan(0);
    expect(order.slice(firstPiece).every((line) => line.fragment)).toBe(true);
    expect(findLines(lines, 'all', 'today')[0].source).toBe('Today');
  });

  it('NFR-119-03: answers a search within 100 ms', () => {
    const start = performance.now();
    for (const word of ['t', 'to', 'tod', 'today', 'zzz']) findLines(lines, 'all', word);
    expect((performance.now() - start) / 5).toBeLessThan(100);
  });

  it('FR-119-29: finds a missing and an unknown placeholder, as the server does', () => {
    expect(placeholdersOf('{a} of {b}, {a}')).toEqual(['{a}', '{b}']);
    expect(placeholderFaults('{count} found', 'found {cont}')).toEqual({ missing: ['{count}'], unknown: ['{cont}'] });
    expect(placeholderFaults('{count} found', 'បាន {count}')).toEqual({ missing: [], unknown: [] });
  });

  it('FR-119-09: sees when a text is in the other language', () => {
    expect(looksLikeOtherLanguage('en', 'Read the ពាក្យ below')).toBe(false);
    expect(looksLikeOtherLanguage('en', 'អត្ថបទជាភាសាខ្មែរ VMS')).toBe(true);
    expect(looksLikeOtherLanguage('km', 'English only')).toBe(true);
    expect(looksLikeOtherLanguage('km', 'ខ្មែរ and English')).toBe(false);
  });
});
