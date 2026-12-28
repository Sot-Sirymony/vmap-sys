import { useMemo, useState } from 'react';
import type { CommunicationMessage, CommunicationMessageRequest, CommunicationStatus, NewMessageDraft, Partner } from '../../types/vision';
import { generateMessageBody, type MessageTone } from '../../utils/communicationMessageGenerator';
import { useMessageLanguage } from '../../hooks/useMessageLanguage';
import { translate, type Language } from '../../i18n/translate';

/** The message's text fields, by their stored names. */
export const MESSAGE_TEXT_FIELDS = [
  'partnerId', 'relatedDreamId', 'relatedGoalId', 'relatedTaskId', 'relatedObstacleId', 'relatedHelperId',
  'audience', 'purpose', 'subject', 'hook', 'problem', 'request', 'benefitToPartner', 'wordPicture', 'expectedOutcome',
  'objectionsAndAnswers', 'socialProof', 'valueComparison', 'callToAction', 'messageBody', 'followUpDate',
  // V66 (GS-FR-22, D-66-15): what they lose by saying no, my proof, and the result.
  'theirLoss', 'myProof', 'result',
  // V69 (DC-FR-06).
  'nextStep',
] as const;
export type MessageTextField = typeof MESSAGE_TEXT_FIELDS[number];
type MessageText = Record<MessageTextField, string>;

/** V48 (FR-48-09): the fields behind Make it stronger; filled ones open it. */
export const STRONGER_FIELDS: MessageTextField[] = [
  'audience', 'purpose', 'hook', 'problem', 'wordPicture', 'socialProof', 'valueComparison', 'objectionsAndAnswers',
  'expectedOutcome', 'callToAction', 'theirLoss', 'myProof', 'nextStep',
];

/** The fields the page assistant may fill (AH-FR-06). */
const ASSISTANT_FIELDS: MessageTextField[] = [
  'audience', 'purpose', 'subject', 'hook', 'problem', 'request', 'benefitToPartner', 'wordPicture', 'expectedOutcome',
  'objectionsAndAnswers', 'socialProof', 'valueComparison', 'callToAction', 'messageBody',
];
const STATUSES: CommunicationStatus[] = ['DRAFT', 'SENT', 'FOLLOWED_UP', 'REPLIED', 'CLOSED'];

const EMPTY: MessageText = Object.fromEntries(MESSAGE_TEXT_FIELDS.map((field) => [field, ''])) as MessageText;

function text(value: string | number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

function optionalNumber(value: string) {
  return value ? Number(value) : undefined;
}

/** V48 (FR-48-09): a subject offered from the request until the user writes one. */
export function suggestedSubject(request: string): string {
  const first = request.trim().split('\n')[0] ?? '';
  return first.length > 80 ? `${first.slice(0, 77).trimEnd()}…` : first;
}

/**
 * The Communication form's state: every stored field, the status, the tone
 * and whether the subject and body were written by hand. While they were
 * not, the subject is suggested from the request and the body is written
 * from the answers (FR-48-09); typing in either stops that.
 */
export function useMessageForm(partners: Partner[]) {
  const [values, setValues] = useState<MessageText>(EMPTY);
  const [status, setStatus] = useState<CommunicationStatus>('DRAFT');
  // V106 (FR-106-16): a sent message has a follow-up date unless this is chosen.
  const [noFollowUp, setNoFollowUp] = useState(false);
  // FR-54.3: not stored; chosen before the message is written.
  const [tone, setTone] = useState<MessageTone>('DEFAULT');
  const [subjectByHand, setSubjectByHand] = useState(false);
  const [bodyByHand, setBodyByHand] = useState(false);

  const partner = partners.find((item) => String(item.id) === values.partnerId) ?? null;

  // V106 (FR-106-33): the message's own language.
  const { language, choose } = useMessageLanguage();

  function bodyFrom(next: MessageText, nextTone: MessageTone = tone, inLanguage = language): string {
    return generateMessageBody({
      recipient: next.audience || partners.find((item) => String(item.id) === next.partnerId)?.name || translate(inLanguage, 'there'),
      hook: next.hook,
      purpose: next.purpose,
      problem: next.problem,
      wordPicture: next.wordPicture,
      objectionsAndAnswers: next.objectionsAndAnswers,
      socialProof: next.socialProof,
      valueComparison: next.valueComparison,
      request: next.request,
      nextStep: next.nextStep,
      expectedOutcome: next.expectedOutcome,
      benefitToPartner: next.benefitToPartner,
      callToAction: next.callToAction,
    }, nextTone, inLanguage);
  }

  /** Sets one field; the suggested subject and the written body follow the answers until typed over. */
  const set = (field: MessageTextField) => (value: string) => {
    if (field === 'subject' || field === 'messageBody') {
      (field === 'subject' ? setSubjectByHand : setBodyByHand)(value.trim().length > 0);
      setValues((current) => ({ ...current, [field]: value }));
      return;
    }
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (field === 'request' && !subjectByHand) {
        next.subject = suggestedSubject(value);
      }
      if (!bodyByHand && next.request.trim()) {
        next.messageBody = bodyFrom(next);
      }
      return next;
    });
  };

  function chooseTone(nextTone: MessageTone) {
    setTone(nextTone);
    if (!bodyByHand && values.request.trim()) {
      setValues((current) => ({ ...current, messageBody: bodyFrom(current, nextTone) }));
    }
  }

  /** "Generate message": writes the body from the answers again, over any hand edits (FR-17.3, FR-52.2). */
  async function chooseLanguage(next: Language, rewrite: boolean) {
    await choose(next);
    if (rewrite && values.request.trim()) {
      setValues((current) => ({ ...current, messageBody: bodyFrom(current, tone, next) }));
      setBodyByHand(false);
    }
  }

  function regenerate() {
    setValues((current) => ({ ...current, messageBody: bodyFrom(current) }));
    setBodyByHand(false);
  }

  function replace(next: MessageText, nextStatus: CommunicationStatus = 'DRAFT') {
    setValues(next);
    setStatus(nextStatus);
    setSubjectByHand(next.subject.trim().length > 0);
    setBodyByHand(next.messageBody.trim().length > 0);
  }

  function load(message: CommunicationMessage) {
    setNoFollowUp(message.noFollowUp ?? false);
    replace({
      ...EMPTY,
      ...Object.fromEntries(MESSAGE_TEXT_FIELDS.map((field) => [field, text(message[field as keyof CommunicationMessage] as string | number | null)])),
    } as MessageText, message.status);
  }

  function reset() {
    replace(EMPTY);
    setTone('DEFAULT');
    setNoFollowUp(false);
  }

  /** Keeps the partner and links for "Save and add another"; clears what was written. */
  function clearWriting() {
    setValues((current) => ({
      ...EMPTY,
      partnerId: current.partnerId, relatedDreamId: current.relatedDreamId, relatedGoalId: current.relatedGoalId,
      relatedTaskId: current.relatedTaskId, followUpDate: current.followUpDate,
    }));
    setSubjectByHand(false);
    setBodyByHand(false);
  }

  /** A follow-up or thank-you to the same partner (AH-FR-49, AH-FR-65). */
  function fillDraft(draft: NewMessageDraft) {
    replace({
      ...EMPTY,
      partnerId: text(draft.partnerId), subject: draft.subject, request: draft.request, messageBody: draft.messageBody,
      relatedDreamId: text(draft.relatedDreamId), relatedGoalId: text(draft.relatedGoalId), relatedTaskId: text(draft.relatedTaskId),
    });
  }

  /** Fills from a link (?create=message&...); the rest stays blank. */
  function fillFrom(params: Partial<Record<MessageTextField, string>>) {
    const next = { ...EMPTY, ...params };
    if (next.request.trim()) {
      next.subject = next.subject || suggestedSubject(next.request);
      next.messageBody = next.messageBody || bodyFrom(next);
    }
    setValues(next);
    setStatus('DRAFT');
    setSubjectByHand(Boolean(params.subject));
    setBodyByHand(Boolean(params.messageBody));
  }

  function toRequest(): CommunicationMessageRequest {
    return {
      partnerId: optionalNumber(values.partnerId),
      relatedDreamId: optionalNumber(values.relatedDreamId),
      relatedGoalId: optionalNumber(values.relatedGoalId),
      relatedTaskId: optionalNumber(values.relatedTaskId),
      audience: values.audience,
      purpose: values.purpose,
      subject: values.subject,
      hook: values.hook,
      problem: values.problem,
      request: values.request,
      benefitToPartner: values.benefitToPartner,
      wordPicture: values.wordPicture,
      expectedOutcome: values.expectedOutcome,
      objectionsAndAnswers: values.objectionsAndAnswers,
      socialProof: values.socialProof,
      valueComparison: values.valueComparison,
      callToAction: values.callToAction,
      messageBody: values.messageBody,
      status,
      followUpDate: noFollowUp ? undefined : values.followUpDate || undefined,
      noFollowUp,
      relatedObstacleId: optionalNumber(values.relatedObstacleId) ?? null,
      relatedHelperId: optionalNumber(values.relatedHelperId) ?? null,
      theirLoss: values.theirLoss,
      myProof: values.myProof,
      result: values.result,
      nextStep: values.nextStep,
    };
  }

  /** What the page assistant reads (AH-FR-05). */
  function read() {
    const { relatedObstacleId: _obstacle, relatedHelperId: _helper, ...rest } = values;
    return { ...rest, status };
  }

  /** A field the page assistant fills; a proposed status only fills the form (AH-FR-52). */
  function apply(field: string, value: string) {
    if (field === 'status') {
      if ((STATUSES as string[]).includes(value)) {
        setStatus(value as CommunicationStatus);
      }
      return;
    }
    if ((ASSISTANT_FIELDS as string[]).includes(field)) {
      set(field as MessageTextField)(value);
    }
  }

  /** V98 (FR-98-13): what an unfinished message keeps for this tab. */
  const kept = useMemo(() => ({ values, status, tone, subjectByHand, bodyByHand, noFollowUp }),
    [values, status, tone, subjectByHand, bodyByHand, noFollowUp]);

  function restoreKept(draft: typeof kept) {
    setValues({ ...EMPTY, ...draft.values });
    setStatus(draft.status);
    setTone(draft.tone);
    setSubjectByHand(draft.subjectByHand);
    setBodyByHand(draft.bodyByHand);
    setNoFollowUp(draft.noFollowUp ?? false);
  }

  return {
    kept, restoreKept, values, set, status, setStatus, noFollowUp, setNoFollowUp, language, chooseLanguage, bodyByHand, tone, chooseTone, regenerate, partner,
    load, reset, clearWriting, fillDraft, fillFrom, toRequest, read, apply,
  };
}

export type MessageForm = ReturnType<typeof useMessageForm>;
