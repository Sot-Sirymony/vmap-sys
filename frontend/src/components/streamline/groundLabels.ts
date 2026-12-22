import { tr } from '../../i18n/translate';
import type { BeliefBasis, LimitSource, StreamlineSize } from '../../types/streamline';

// V82 (BRD 82): words for Boil it down and the size check. Status in words, never only colour (NFR-82-02).

export const BASIS_LABELS = (): Record<BeliefBasis, string> => ({
  CHECKED: tr('Checked fact'),
  INHERITED: tr('Inherited'),
  NOT_SURE: tr('Not sure'),
});

export const BASIS_HINTS = (): Record<BeliefBasis, string> => ({
  CHECKED: tr('I have seen it for myself or measured it'),
  INHERITED: tr('Someone told me, or it is how it has always been done'),
  NOT_SURE: tr('I do not know yet'),
});

export const LIMIT_SOURCE_LABELS = (): Record<LimitSource, string> => ({
  PHYSICS: tr('Physics or nature'),
  LAW_OR_SAFETY: tr('Law or safety'),
  PERSON: tr('A person'),
  SUPPLIER_OR_MARKET: tr('A supplier or the market'),
  HABIT: tr('Habit'),
  NOT_SURE: tr('Not sure'),
});

export const SIZE_LABELS = (): Record<StreamlineSize, string> => ({
  BIG: tr('Big'),
  NEW: tr('New'),
  STUCK: tr('Stuck'),
  SMALL: tr('Small'),
});

/** FR-82-10: "Big", "Big and stuck", "Big, new and stuck". */
export function sizeWords(sizes: StreamlineSize[] | undefined): string {
  const words = (sizes ?? []).map((size, index) => {
    const word = SIZE_LABELS()[size];
    return index === 0 ? word : word.toLocaleLowerCase();
  });
  if (words.length === 0) return '';
  if (words.length === 1) return words[0];
  return tr('{first} and {last}', { first: words.slice(0, -1).join(', '), last: words[words.length - 1] });
}

/** FR-82-11: Big, New or Stuck are worth boiling down first. */
export function worthBoilingDown(sizes: StreamlineSize[] | undefined): boolean {
  return (sizes ?? []).some((size) => size !== 'SMALL');
}

/** FR-82-16: the five questions, in original wording. Each one starts a new belief line. */
export const FIVE_QUESTIONS = (): string[] => [
  tr('What am I sure is true?'),
  tr('What is this made of?'),
  tr('Who set this requirement?'),
  tr('What happens if I delete this?'),
  tr('What would I build if nobody had built it before?'),
];

/** FR-82-14: a sentence that starts with one of these may name a tool, not a result. */
const TOOL_WORDS = ['buy', 'get', 'use', 'hire', 'install'];

export function startsWithTool(sentence: string): boolean {
  const first = sentence.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') ?? '';
  return TOOL_WORDS.includes(first);
}

/** FR-82-17: "The parts come to 80 of a usual 600: 13%. The other 87% is where to look for assumptions." */
export function gapSentence(total: number | null, usual: number | null, share: number | null): string {
  if (total === null || usual === null || share === null) return '';
  const rest = Math.max(0, 100 - share);
  const first = tr('The parts come to {total} of a usual {usual}: {share}%.', { total: plain(total), usual: plain(usual), share });
  return rest > 0 ? `${first} ${tr('The other {rest}% is where to look for assumptions.', { rest })}` : first;
}

function plain(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}
