import { tr } from '../i18n/translate';

/**
 * V102 (FR-102-24): a number with the right word, "1 goal" or "3 goals".
 * Each word has two entries, so a language without plurals gives both the same.
 */
const WORDS = {
  visionAreas: ['1 vision area', '{count} vision areas'],
  dreams: ['1 dream', '{count} dreams'],
  goals: ['1 goal', '{count} goals'],
  steps: ['1 step', '{count} steps'],
  tasks: ['1 task', '{count} tasks'],
  partners: ['1 partner', '{count} partners'],
} as const;

export type CountedWord = keyof typeof WORDS;

export function countOf(word: CountedWord, count: number): string {
  const [one, many] = WORDS[word];
  return count === 1 ? tr(one) : tr(many, { count });
}

export type Counts = Partial<Record<CountedWord, number>>;

const ORDER = Object.keys(WORDS) as CountedWord[];

export function totalOf(counts: Counts): number {
  return ORDER.reduce((sum, word) => sum + (counts[word] ?? 0), 0);
}

export function addCounts(all: Counts[]): Counts {
  return Object.fromEntries(ORDER.map((word) => [word, all.reduce((sum, counts) => sum + (counts[word] ?? 0), 0)]));
}

/** "1 goal, 2 steps, 6 tasks"; words with nothing are left out. */
export function listCounts(counts: Counts): string {
  return ORDER.filter((word) => counts[word]).map((word) => countOf(word, counts[word] ?? 0)).join(', ');
}

/** The same inside a sentence: "1 goal, 2 steps and 6 tasks". */
export function sentenceCounts(counts: Counts): string {
  const parts = ORDER.filter((word) => counts[word]).map((word) => countOf(word, counts[word] ?? 0));
  const last = parts.pop() ?? '';
  return parts.length ? tr('{first} and {last}', { first: parts.join(', '), last }) : last;
}
