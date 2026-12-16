import type { PlanClarification, PlanDraftContent, RefineAction } from '../../types/vision';

/**
 * V58: the rules and words of step 3, Goals. Everything here is rule-based
 * (no AI) and runs on the device, so hints update as the user types. The
 * server's rule check stays the gate at Check and add (NFR-58-03).
 */

/** R-02 Should, unchanged: more new goals than this spread the user thin (FR-58-02). */
export const MAX_NEW_GOALS = 5;

/**
 * FR-58-04: the BRD 56 measure rule, as `DreamClarity.success` on the server:
 * a number, or a test word. Khmer has no spaces, so a Khmer word is a plain match.
 */
const TEST_WORDS = [
  'without', 'every', 'each', 'at least', 'by', 'pass', 'passed', 'finish', 'finished', 'complete', 'completed',
  'per', 'times', 'score', 'certificate', 'degree', 'published', 'signed', 'launch', 'launched', 'km', 'kg',
  'ដោយមិន', 'រៀងរាល់', 'រាល់', 'យ៉ាងតិច', 'ត្រឹម', 'ប្រឡងជាប់', 'បញ្ចប់', 'ទទួលបាន', 'សញ្ញាបត្រ', 'ដង', 'គីឡូ',
];
const DIGIT = /[0-9០-៩]/;
const KHMER = /[ក-៿]/;
const LETTER = /\p{L}/u;

function hasWord(lower: string, word: string): boolean {
  if (KHMER.test(word)) {
    return lower.includes(word);
  }
  let from = lower.indexOf(word);
  while (from >= 0) {
    const before = lower.charAt(from - 1);
    const after = lower.charAt(from + word.length);
    if (!LETTER.test(before) && !LETTER.test(after)) {
      return true;
    }
    from = lower.indexOf(word, from + 1);
  }
  return false;
}

export type MeasureState = 'MISSING' | 'COULD_BE_CLEARER' | 'CLEAR';

/** FR-58-04: a hint only; R-02 still checks that a measure is there. */
export function measureState(text: string | null | undefined): MeasureState {
  const value = (text ?? '').trim();
  if (!value) {
    return 'MISSING';
  }
  const lower = value.toLowerCase();
  return DIGIT.test(value) || TEST_WORDS.some((word) => hasWord(lower, word)) ? 'CLEAR' : 'COULD_BE_CLEARER';
}

/** FR-58-05: a goal date after the dream's (the R-04 Must item, shown early on its own step). */
export function afterDream(goalDate: string | null | undefined, dreamDate: string | null | undefined): boolean {
  return !!goalDate && !!dreamDate && goalDate > dreamDate;
}

/** FR-58-09: the six ways to change suggestions, each with what it does. */
export const CHANGE_CHOICES: { action: RefineAction; label: string; line: string }[] = [
  { action: 'FEWER', label: 'Fewer goals', line: 'Combine into fewer, bigger goals' },
  { action: 'MORE', label: 'More goals', line: 'Break into more, smaller goals' },
  { action: 'SMALLER', label: 'Smaller goals', line: 'Easier to reach' },
  { action: 'BOLDER', label: 'Bolder goals', line: 'More ambitious' },
  { action: 'EARLIER', label: 'Sooner dates', line: 'Bring the dates closer' },
  { action: 'LATER', label: 'Later dates', line: 'Give each goal more time' },
];

/** FR-58-12: the coverage question asked of the user's own success line. */
export const MISSING_QUESTION = 'What is still missing from my goals?';

/**
 * FR-58-12, NFR-58-04: a "Not yet" note goes with later goal suggestions the
 * user starts, as one more clarifying answer (at most six are sent).
 */
export function answersWithCoverage(content: PlanDraftContent, answers = content.clarifications ?? []): PlanClarification[] {
  const note = content.goalsCover === 'NOT_YET' ? (content.coverageNote ?? '').trim() : '';
  if (!note) {
    return answers;
  }
  return [...answers.filter((item) => item.question !== MISSING_QUESTION), { question: MISSING_QUESTION, answer: note }].slice(-6);
}
