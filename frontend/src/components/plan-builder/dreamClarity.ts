import type { ClarifyField, ClarityState, Dream, DreamClarity, DreamClarityPart, DreamPart } from '../../types/vision';

/**
 * V56: the words of the dream card on Your dream. The clarity states come
 * from the server's rule check (FR-56-03, FR-56-17); this file only says each
 * part in plain words, in the method's order. All text is original (no book
 * text) and goes through tr() for Khmer (FR-56-20).
 */

/** FR-56-01: the five parts, in the method's order. */
export const DREAM_PARTS: DreamPart[] = ['TITLE', 'WHY_IMPORTANT', 'SUCCESS_DEFINITION', 'TARGET_DATE', 'PRIORITY'];
/** FR-56-06: the four parts the clarity line counts. */
export const COUNTED_PARTS: ClarifyField[] = ['TITLE', 'WHY_IMPORTANT', 'SUCCESS_DEFINITION', 'TARGET_DATE'];

export const PART_LABELS: Record<DreamPart, string> = {
  TITLE: 'What you want',
  WHY_IMPORTANT: 'Why it matters',
  SUCCESS_DEFINITION: 'What success looks like',
  TARGET_DATE: 'When',
  PRIORITY: 'Priority',
};

export const STATE_LABELS: Record<ClarityState, string> = {
  CLEAR: 'Clear',
  COULD_BE_CLEARER: 'Could be clearer',
  MISSING: 'Missing',
};

/** FR-56-05: one hint per part. The same English words as the server's R-02 fix text, so both translate alike. */
export const PART_HINTS: Record<DreamPart, string> = {
  TITLE: 'Say what you will have, do or be. A general word like "happy" or "better" is hard to plan.',
  WHY_IMPORTANT: 'Say why this matters to you, and to whom. A real reason keeps you going.',
  SUCCESS_DEFINITION: 'Say how you will know you have done it. A number or a clear test helps.',
  TARGET_DATE: 'Pick a date after today that you can really reach.',
  PRIORITY: 'Say how important this dream is to you now.',
};

/** FR-56-05: one example per part, from a short fixed list, never from other users' data. */
export const PART_EXAMPLES: Record<DreamPart, string> = {
  TITLE: 'Run a 5 km race with my sister',
  WHY_IMPORTANT: 'I want the energy to play with my children and to stay well as I get older.',
  SUCCESS_DEFINITION: 'Run 5 km without stopping',
  TARGET_DATE: 'A date 6 to 12 months from now',
  PRIORITY: 'High, if this comes first this year',
};

/** FR-56-10: one question from the method per part, for use without AI. Original wording. */
export const METHOD_QUESTIONS: Record<ClarifyField, string> = {
  TITLE: 'What exactly do you want to have, do or be?',
  WHY_IMPORTANT: 'Why does this matter to you, and to whom?',
  SUCCESS_DEFINITION: 'How will you know you have done it? What could you count or show?',
  TARGET_DATE: 'By when do you want to achieve it?',
};

/** The DOM id of a part's field, matching fieldId('dream', …) so Show me can focus it (FR-53-05). */
export const PART_FIELD_IDS: Record<DreamPart, string> = {
  TITLE: 'pb-dream-title',
  WHY_IMPORTANT: 'pb-dream-why',
  SUCCESS_DEFINITION: 'pb-dream-success',
  TARGET_DATE: 'pb-dream-date',
  PRIORITY: 'pb-dream-priority',
};

/** A part's saved value as text ('' when empty). */
export function partValue(dream: Dream, part: DreamPart): string {
  switch (part) {
    case 'TITLE': return dream.title ?? '';
    case 'WHY_IMPORTANT': return dream.whyImportant ?? '';
    case 'SUCCESS_DEFINITION': return dream.successDefinition ?? '';
    case 'TARGET_DATE': return dream.targetDate ?? '';
    default: return dream.priority ?? '';
  }
}

/** The dream with one part changed, for the update request. */
export function withPart(dream: Dream, part: DreamPart, value: string): Dream {
  switch (part) {
    case 'TITLE': return { ...dream, title: value };
    case 'WHY_IMPORTANT': return { ...dream, whyImportant: value || undefined };
    case 'SUCCESS_DEFINITION': return { ...dream, successDefinition: value || undefined };
    case 'TARGET_DATE': return { ...dream, targetDate: value || undefined };
    default: return { ...dream, priority: (value || 'MEDIUM') as Dream['priority'] };
  }
}

/**
 * Part states while the server's answer is not in yet (or could not be had):
 * empty is Missing, anything else is taken as clear. The server's check
 * replaces this as soon as it answers (NFR-56-01: usable before it does).
 */
export function fallbackClarity(dream: Dream): DreamClarity {
  const parts: DreamClarityPart[] = DREAM_PARTS.map((part) => ({ part, state: partValue(dream, part).trim() ? 'CLEAR' : 'MISSING' }));
  return { dreamId: dream.id, clearCount: parts.filter((item) => item.part !== 'PRIORITY' && item.state === 'CLEAR').length,
    partCount: 4, parts };
}

export function stateOf(clarity: DreamClarity, part: DreamPart): ClarityState {
  return clarity.parts.find((item) => item.part === part)?.state ?? 'MISSING';
}

/** FR-56-07: the unclear parts, missing ones first, each group in the method's order. */
export function unclearParts(clarity: DreamClarity): ClarifyField[] {
  const missing = COUNTED_PARTS.filter((part) => stateOf(clarity, part) === 'MISSING');
  const vague = COUNTED_PARTS.filter((part) => stateOf(clarity, part) === 'COULD_BE_CLEARER');
  return [...missing, ...vague];
}

/** FR-56-15: how far away the target date is, in plain words, for tr(). */
export function dateHelp(targetDate: string | undefined | null, today: string, dreamType?: Dream['dreamType']):
  { text: string; values?: Record<string, number>; shortTermFar?: boolean } | null {
  if (!targetDate) {
    return null;
  }
  if (targetDate < today) {
    return { text: 'That date has passed.' };
  }
  if (targetDate === today) {
    return { text: 'That date is today.' };
  }
  const days = Math.round((Date.parse(`${targetDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  const shortTermFar = dreamType === 'SHORT_TERM' && days > 366;
  if (days < 14) {
    return { text: days === 1 ? 'Tomorrow' : 'In {count} days', values: { count: days }, shortTermFar };
  }
  if (days < 61) {
    return { text: 'In {count} weeks', values: { count: Math.round(days / 7) }, shortTermFar };
  }
  const months = Math.round(days / 30.44);
  return months >= 24 && months % 12 === 0
    ? { text: 'In {count} years', values: { count: months / 12 }, shortTermFar }
    : { text: 'In {count} months', values: { count: months }, shortTermFar };
}
