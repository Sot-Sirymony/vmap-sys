import type { Verse, VersePart } from '../types/growth';

export const VERSE_PARTS: VersePart[] = ['verseText', 'ownWords', 'whyMatters'];

/** V136 (FR-136-02): the reference with the Khmer book name. Other books stay as they were typed. */
export function khmerReference(reference: string) {
  return reference.replace(/^Proverbs\b/i, 'សុភាសិត');
}

export type VerseOrder = 'newest' | 'oldest' | 'proverbs';

/** V136 (FR-136-22): the server sends newest first; typed references come after Proverbs order. */
export function sortVerses(verses: Verse[], order: VerseOrder): Verse[] {
  if (order === 'newest') return verses;
  if (order === 'oldest') return [...verses].reverse();
  const place = (verse: Verse) => (verse.chapter && verse.verseNumber ? verse.chapter * 1000 + verse.verseNumber : Number.MAX_SAFE_INTEGER);
  return [...verses].sort((a, b) => place(a) - place(b));
}
