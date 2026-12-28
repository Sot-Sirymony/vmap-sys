import { ApiError, type FieldError } from '../api/apiClient';
import { NoAnswerError } from '../api/noAnswer';
import { tr } from '../i18n/translate';

/**
 * V94 (BRD V94.0.0): a failed action, ready to show in the window it was
 * started in. `fields` holds the messages that belong beside a field, by the
 * server's field name.
 */
export type FormFailure = {
  message: string;
  fields: Record<string, string>;
  /** FR-94-27: the records of a bulk action that failed, one line each. */
  items?: string[];
  /** V118 (FR-118-15): no answer came in time, so pressing again is what helps. */
  slow?: boolean;
  /** FR-94-23: run when the window with this failure is closed, for example to reload a list. */
  onClose?: () => void;
};

/** A failure that is already worded, so the window shows it as it is. */
export class ActionFailure extends Error {
  readonly failure: FormFailure;

  constructor(failure: FormFailure) {
    super(failure.message);
    this.name = 'ActionFailure';
    this.failure = failure;
  }
}

type FailureOptions = {
  /** False for a question without typed text, so the message does not speak of it. */
  keepsText?: boolean;
};

/** Required fields the person picks or dates, so "Write..." would be the wrong word. */
const DATE_FIELD = /(date|day|week)$/i;
const CHOICE_FIELD = /(id|priority|status|type|kind|mode|severity)$/i;

/** The names people see for fields that are not in the form, or hidden (FR-94-15). */
const FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  name: 'Name',
  owner: 'Owner',
  description: 'Description',
  dueDate: 'Due Date',
  startDate: 'Start Date',
  targetDate: 'Target Date',
  moonshotVision: 'Moonshot vision',
  blockerReason: 'Blocker Reason',
  nextAction: 'Next Action',
  letterRank: 'Rank',
};

/**
 * The validator's own wording ("size must be between 0 and 220"). A rule with a
 * message written for people keeps it; only these are replaced by a sentence.
 */
const VALIDATOR_WORDING = /^(must (not )?(be|match)|size must be|length must be)\b/i;

function requiredMessage(field: string) {
  if (field === 'title') return tr('Write a title.');
  if (field === 'name') return tr('Write a name.');
  if (DATE_FIELD.test(field)) return tr('Choose a date.');
  if (CHOICE_FIELD.test(field)) return tr('Choose one from the list.');
  return tr('Fill in this field.');
}

function sizeMessage({ min, max }: FieldError) {
  if (min !== undefined && max !== undefined) return tr('Use {min} to {max} characters.', { min, max });
  if (max !== undefined) return tr('Use at most {max} characters.', { max });
  return min === undefined ? undefined : tr('Use at least {min} characters.', { min });
}

/** FR-94-21: the sentence for a broken rule, or undefined for a rule this page does not know. */
function ruleMessage(error: FieldError): string | undefined {
  switch (error.rule) {
    case 'NotBlank':
    case 'NotNull':
    case 'NotEmpty':
      return requiredMessage(error.field);
    case 'Size':
      return sizeMessage(error);
    case 'Min':
    case 'DecimalMin':
      return error.min === undefined ? undefined : tr('Use {min} or more.', { min: error.min });
    case 'Max':
    case 'DecimalMax':
      return error.max === undefined ? undefined : tr('Use {max} or less.', { max: error.max });
    case 'Positive':
      return tr('Use a number above 0.');
    case 'PositiveOrZero':
      return tr('Use {min} or more.', { min: 0 });
    case 'Email':
      return tr('Write a full email address, for example name@example.com.');
    default:
      return undefined;
  }
}

function fieldMessage(error: FieldError) {
  const sentence = VALIDATOR_WORDING.test(error.message) ? ruleMessage(error) : undefined;
  return sentence ?? tr(error.message);
}

/** "helpers[2].note" belongs to the field "helpers" of the form. */
function formField(serverField: string) {
  return serverField.replace(/[[.].*$/, '');
}

function fieldMessages(errors: FieldError[]) {
  const fields: Record<string, string> = {};
  errors.forEach((error) => {
    const field = formField(error.field);
    fields[field] ??= fieldMessage(error);
  });
  return fields;
}

/** The browser's own words for "no answer", which are never shown (FR-94-18). */
function isUnreachable(error: unknown) {
  return error instanceof NoAnswerError || error instanceof TypeError
    && (!navigator.onLine || /fetch|network|load failed|connection/i.test(error.message));
}

function serverMessage(error: ApiError) {
  return error.status === 404
    ? tr('This record no longer exists. Close this window to refresh the list.')
    : tr(error.message);
}

/** FR-94-18: what to show for a failed action, by its cause (table 6.4 of the BRD). */
export function toFailure(error: unknown, fallback: string, { keepsText = true }: FailureOptions = {}): FormFailure {
  if (error instanceof ActionFailure) {
    return error.failure;
  }
  if (error instanceof ApiError) {
    return { message: serverMessage(error), fields: fieldMessages(error.fieldErrors) };
  }
  if (error instanceof NoAnswerError && error.kind === 'slow') {
    return { message: error.message, fields: {}, slow: true };
  }
  if (isUnreachable(error)) {
    return {
      message: keepsText
        ? tr('VMS could not be reached. Check your internet connection and try again. Your text is still here.')
        : tr('VMS could not be reached. Check your internet connection and try again.'),
      fields: {},
    };
  }
  const known = error instanceof Error && !(error instanceof TypeError) && error.message;
  return { message: known ? tr(error.message) : fallback, fields: {} };
}

/**
 * V118 (FR-118-08, FR-118-13): the one way to put a failure on a page. It gives the sentence of VMS, or `fallback` for
 * a mistake of the program itself. A test keeps new code from showing `error.message` directly.
 */
export function failureText(error: unknown, fallback: string): string {
  if (error instanceof NoAnswerError) return error.message;
  if (error instanceof ApiError || error instanceof ActionFailure) return tr(error.message);
  if (isUnreachable(error)) return tr('VMS could not be reached. Check your internet connection and try again.');
  return error instanceof Error && !(error instanceof TypeError) && error.message ? tr(error.message) : fallback;
}

/** FR-94-11: a check the page made itself, shown beside its fields like the server's. */
export function fieldFailure(fields: Record<string, string>): FormFailure {
  return { message: tr('Check the marked fields.'), fields };
}

/** FR-94-23: is this the server's answer that the record is gone? */
export function isGone(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

/**
 * Sends one request for a window. A refusal is thrown already worded for that
 * window; when the record is gone, closing it runs `onGone`, such as reloading
 * the list (FR-94-23).
 */
export async function askServer<T>(request: () => Promise<T>, fallback: string, { keepsText = false, onGone }: FailureOptions & { onGone?: () => void } = {}): Promise<T> {
  try {
    return await request();
  } catch (error) {
    const failure = toFailure(error, fallback, { keepsText });
    throw new ActionFailure(isGone(error) && onGone ? { ...failure, onClose: onGone } : failure);
  }
}

/** FR-94-15: a field message shown away from its field, named in the person's words. */
export function namedFieldMessage(field: string, message: string) {
  const label = FIELD_LABELS[field];
  return label
    ? tr('{field}: {message}', { field: tr(label), message })
    : tr('A field that is not shown here: {message}', { message });
}
