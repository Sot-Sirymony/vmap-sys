import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EVAL_CHECKS, EVAL_GROUPS } from '../components/ai/assistant/AssistantAccuracyCard';
import { REVIEW_FIELD_SECTIONS } from '../components/reviews/ReviewWithAssistant';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V84 (BRD V84.0.0, NFR-84-07): every string of the assistant for everyone, and its server messages, in Khmer. */
const CHANGED = [
  'components/ai/DreamCoachChat.tsx',
  'components/ai/DreamCoachLauncher.tsx',
  'components/ai/assistant/AssistantParts.tsx',
  'components/ai/assistant/AssistantAdminCards.tsx',
  'components/ai/assistant/AssistantAccuracyCard.tsx',
  'components/reviews/GuidedWeeklyReview.tsx',
  'components/reviews/ReviewWithAssistant.tsx',
  'components/ai/assistant/WorkWithPlanSwitch.tsx',
];

/** The metric rows and mode lines passed to tr() by name (FR-84-28). */
const LISTED = [
  'Undo rate', 'Weekly reviews with the assistant', 'Lookups and changes in the chat', 'Lookups and changes on a page',
  'Lookups and changes in a review',
];

/** The messages and lines the server sends (FR-84-06, FR-84-08, FR-84-14, FR-84-22, FR-84-25). */
export const SERVER = [
  "The assistant's test set has not been run yet.", 'The last test run scored {score}, below 85%.',
  'The last test run did not pass every safety check.', 'The last test run used {model}, not the model in use ({current}).',
  'You chose not to make this change.', 'Not done: this request expired.', 'Not done.', 'Filling in the form',
  'This change breaks a rule of this page. Ask the assistant for another version.',
  'Approve all takes the changes of one reply.', 'Approve each of these changes on its own.',
  'Choose the week to review.', 'Review my week needs the Assistant. Ask your admin to turn its tools on.',
  'Choose at least one cohort, or give the tools to everyone.', 'One of these cohorts was not found.',
];

describe('V84 Khmer entries (NFR-84-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has the test groups and checks, the review fields, the metric rows and the server messages', () => {
    const listed = [...LISTED, ...SERVER, ...Object.values(EVAL_GROUPS), ...Object.values(EVAL_CHECKS),
      ...Object.values(REVIEW_FIELD_SECTIONS).map((place) => place.label)];
    expect(listed.filter((text) => !(text in km))).toEqual([]);
  });
});
