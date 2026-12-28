// FR-17.3 / FR-52.2: compose in a fixed persuasive order — Hook, Problem
// (with the word picture folded in), Objections & Answers, Social Proof,
// Value Comparison, Request, Benefit, Expected Outcome, Call to Action —
// including only the parts the user actually filled, in respectful
// language. The draft stays fully editable afterward.
//
// Extracted from CommunicationBuilderPage so FR-52's "byte-for-byte
// unchanged when the four new fields are blank" acceptance criterion is
// directly testable, not just visually inspectable.

import { translate } from '../i18n/translate';
import type { Language } from '../i18n/translate';

export type MessageGeneratorFields = {
  recipient: string;
  purpose: string;
  problem: string;
  wordPicture: string;
  objectionsAndAnswers: string;
  socialProof: string;
  valueComparison: string;
  request: string;
  /** V69 (DC-FR-06): shown after the request; empty says nothing. */
  nextStep?: string;
  expectedOutcome: string;
  benefitToPartner: string;
  callToAction: string;
  hook: string;
};

// Lowercases the first letter so a user's field (often written as its own
// sentence) reads naturally mid-sentence in the generated body. Leaves the
// standalone pronoun "I" capitalized, since lowering it to "i" reads wrong.
function lowerFirst(value: string) {
  if (/^I(\s|'|$)/.test(value)) {
    return value;
  }
  return value.charAt(0).toLowerCase() + value.slice(1);
}

const DEFAULT_CALL_TO_ACTION = 'Would you be open to a short conversation about this? No pressure either way, and thank you for considering it.';

// V106 (FR-106-33): the message has its own language, so each sentence is looked up for that language.
// FR-54.3: an alternate tone for the same generator, not a second one — it
// reuses three existing structured fields rather than adding new ones.
// Positive observation = hook (already "an opening line that earns
// attention"); specific correction = request (already "the specific ask,"
// which for feedback IS the correction); closing confidence = expected
// outcome (already "the hoped-for result").
export type MessageTone = 'DEFAULT' | 'CONSTRUCTIVE_FEEDBACK';

export function generateMessageBody(fields: MessageGeneratorFields, tone: MessageTone = 'DEFAULT', language: Language = 'en'): string {
  if (tone === 'CONSTRUCTIVE_FEEDBACK') {
    return generateConstructiveFeedbackBody(fields, language);
  }
  return generateDefaultBody(fields, language);
}

function framed(language: Language, recipient: string, paragraphs: string[]): string {
  return `${translate(language, 'Dear {name},', { name: recipient })}\n\n${paragraphs.join('\n\n')}\n\n${translate(language, 'Best regards')}`;
}

function generateConstructiveFeedbackBody(fields: MessageGeneratorFields, language: Language): string {
  const paragraphs: string[] = [];
  const say = (text: string, value: string) => translate(language, text, { text: lowerFirst(value.trim()) });
  if (fields.hook.trim()) {
    paragraphs.push(fields.hook.trim());
  }
  if (fields.request.trim()) {
    paragraphs.push(say("One thing I'd love to see change: {text}", fields.request));
  }
  if (fields.nextStep?.trim()) {
    paragraphs.push(say('If you agree, the next step would be this: {text}', fields.nextStep));
  }
  if (fields.expectedOutcome.trim()) {
    paragraphs.push(say('I have real confidence that {text}', fields.expectedOutcome));
  }
  return framed(language, fields.recipient, paragraphs);
}

function generateDefaultBody(fields: MessageGeneratorFields, language: Language): string {
  const paragraphs: string[] = [];
  const say = (text: string, value: string) => translate(language, text, { text: lowerFirst(value.trim()) });

  if (fields.hook.trim()) {
    paragraphs.push(fields.hook.trim());
  }

  const contextSentences: string[] = [];
  if (fields.purpose.trim()) {
    contextSentences.push(translate(language, 'I am working on {text}.', { text: fields.purpose.trim() }));
  }
  if (fields.problem.trim()) {
    contextSentences.push(say('Right now, {text}', fields.problem));
  }
  if (fields.wordPicture.trim()) {
    contextSentences.push(say('To put it plainly: {text}', fields.wordPicture));
  }
  if (contextSentences.length > 0) {
    paragraphs.push(contextSentences.join(' '));
  }

  // FR-52.1/52.2: three freeform blobs, each its own paragraph when filled —
  // same "push verbatim, no synthetic wrapper" treatment as hook above,
  // since the user is expected to already phrase these in their own voice.
  if (fields.objectionsAndAnswers.trim()) {
    paragraphs.push(fields.objectionsAndAnswers.trim());
  }
  if (fields.socialProof.trim()) {
    paragraphs.push(fields.socialProof.trim());
  }
  if (fields.valueComparison.trim()) {
    paragraphs.push(fields.valueComparison.trim());
  }

  if (fields.request.trim()) {
    paragraphs.push(say('I would be grateful for your help with {text}', fields.request));
  }
  if (fields.nextStep?.trim()) {
    paragraphs.push(say('If you agree, the next step would be this: {text}', fields.nextStep));
  }

  const closingSentences: string[] = [];
  if (fields.expectedOutcome.trim()) {
    closingSentences.push(say('Your support would help {text}', fields.expectedOutcome));
  }
  if (fields.benefitToPartner.trim()) {
    closingSentences.push(say('I also hope this could be worthwhile for you: {text}', fields.benefitToPartner));
  }
  if (closingSentences.length > 0) {
    paragraphs.push(closingSentences.join(' '));
  }

  // FR-52.1: a specific call to action replaces the generic closer when
  // supplied — FR-52.3 keeps the original wording when it's left blank.
  paragraphs.push(fields.callToAction.trim() || translate(language, DEFAULT_CALL_TO_ACTION));

  return framed(language, fields.recipient, paragraphs);
}
