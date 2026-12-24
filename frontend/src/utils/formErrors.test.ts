import { describe, expect, it, vi } from 'vitest';
import { ApiError, type FieldError } from '../api/apiClient';
import { refusedFields } from '../test/dialogErrors';
import { bulkFailure, runForEach } from './bulkResult';
import { ActionFailure, askServer, fieldFailure, isGone, namedFieldMessage, toFailure } from './formErrors';

function fieldText(error: FieldError) {
  return Object.values(toFailure(refusedFields(error), 'Unable to save.').fields)[0];
}

describe('toFailure, by field rule (V94 table 6.3)', () => {
  it.each<[string, FieldError, string]>([
    ['a title that is empty', { field: 'title', message: 'must not be blank', rule: 'NotBlank' }, 'Write a title.'],
    ['a name that is empty', { field: 'name', message: 'must not be blank', rule: 'NotBlank' }, 'Write a name.'],
    ['a date that is missing', { field: 'dueDate', message: 'must not be null', rule: 'NotNull' }, 'Choose a date.'],
    ['a choice that is missing', { field: 'visionAreaId', message: 'must not be null', rule: 'NotNull' }, 'Choose one from the list.'],
    ['another empty field', { field: 'owner', message: 'must not be empty', rule: 'NotEmpty' }, 'Fill in this field.'],
    ['a text that is too long', { field: 'title', message: 'size must be between 0 and 220', rule: 'Size', max: 220 }, 'Use at most 220 characters.'],
    ['a text outside its range', { field: 'reason', message: 'size must be between 10 and 500', rule: 'Size', min: 10, max: 500 }, 'Use 10 to 500 characters.'],
    ['a text that is too short', { field: 'reason', message: 'size must be between 10 and 2147483647', rule: 'Size', min: 10 }, 'Use at least 10 characters.'],
    ['a number that is too low', { field: 'progressPercent', message: 'must be greater than or equal to 0', rule: 'Min', min: 0 }, 'Use 0 or more.'],
    ['a number that is too high', { field: 'progressPercent', message: 'must be less than or equal to 100', rule: 'DecimalMax', max: 100 }, 'Use 100 or less.'],
    ['a number that must be above 0', { field: 'amount', message: 'must be greater than 0', rule: 'Positive' }, 'Use a number above 0.'],
    ['a number that may be 0', { field: 'amount', message: 'must be greater than or equal to 0', rule: 'PositiveOrZero' }, 'Use 0 or more.'],
    ['an email', { field: 'email', message: 'must be a well-formed email address', rule: 'Email' }, 'Write a full email address, for example name@example.com.'],
    ['a rule this page does not know', { field: 'code', message: 'must match "[A-Z]+"', rule: 'Pattern' }, 'must match "[A-Z]+"'],
    ['a rule with its own sentence', { field: 'dueDate', message: 'The date is after the step date.', rule: 'NotNull' }, 'The date is after the step date.'],
    ['a limit the server did not send', { field: 'code', message: 'size must be between 0 and 5', rule: 'Size' }, 'size must be between 0 and 5'],
  ])('words %s', (_case, error, expected) => {
    expect(fieldText(error)).toBe(expected);
  });

  it('puts the error of a list entry on its field, and keeps the first message', () => {
    const { fields } = toFailure(refusedFields(
      { field: 'helpers[2].note', message: 'First.' }, { field: 'helpers[3].note', message: 'Second.' },
    ), 'x');
    expect(fields).toEqual({ helpers: 'First.' });
  });
});

describe('toFailure, by cause (V94 table 6.4)', () => {
  it('shows the sentence of the server', () => {
    expect(toFailure(new ApiError('The dream is archived.', 409), 'x')).toEqual({ message: 'The dream is archived.', fields: {} });
  });

  it('says what to do when the record is gone', () => {
    const error = new ApiError('Goal not found', 404);
    expect(isGone(error)).toBe(true);
    expect(toFailure(error, 'x').message).toBe('This record no longer exists. Close this window to refresh the list.');
  });

  it('never shows the words of the browser when there is no answer', () => {
    const error = new TypeError('Failed to fetch');
    expect(toFailure(error, 'x').message).toBe('VMS could not be reached. Check your internet connection and try again. Your text is still here.');
    expect(toFailure(error, 'x', { keepsText: false }).message).toBe('VMS could not be reached. Check your internet connection and try again.');
  });

  it('uses the fallback for an unknown failure and for a mistake in the page', () => {
    expect(toFailure('nope', 'Unable to save.').message).toBe('Unable to save.');
    expect(toFailure(new TypeError('x is undefined'), 'Unable to save.').message).toBe('Unable to save.');
    expect(toFailure(new Error('Own words.'), 'Unable to save.').message).toBe('Own words.');
  });
});

describe('askServer', () => {
  it('passes the answer on, and words a refusal once', async () => {
    await expect(askServer(() => Promise.resolve(5), 'x')).resolves.toBe(5);
    const refused = await askServer(() => Promise.reject(new Error('No.')), 'x').catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(ActionFailure);
    expect(toFailure(refused, 'other').message).toBe('No.');
  });

  it('refreshes when the window about a missing record closes', async () => {
    const onGone = vi.fn();
    const refused = await askServer(() => Promise.reject(new ApiError('gone', 404)), 'x', { onGone }).catch((error: unknown) => error);
    expect(onGone).not.toHaveBeenCalled();
    toFailure(refused, 'x').onClose?.();
    expect(onGone).toHaveBeenCalledOnce();
  });
});

describe('messages away from their field', () => {
  it('names a field people know, and says so for one they do not', () => {
    expect(namedFieldMessage('letterRank', 'Choose one from the list.')).toBe('Rank: Choose one from the list.');
    expect(namedFieldMessage('secret', 'Too long.')).toBe('A field that is not shown here: Too long.');
    expect(fieldFailure({ title: 'Write a title.' })).toEqual({ message: 'Check the marked fields.', fields: { title: 'Write a title.' } });
  });
});

describe('bulk results', () => {
  it('goes on after a failure and reports each record', async () => {
    const result = await runForEach([1, 2, 3], (id) => (id === 2 ? Promise.reject(new Error('Locked.')) : Promise.resolve()), 'x');
    expect(result).toEqual({ done: [1, 3], failed: [{ id: 2, reason: 'Locked.' }] });
  });

  it('lists ten at most (FR-94-30)', () => {
    const failed = Array.from({ length: 13 }, (_, id) => ({ id, reason: 'Locked.' }));
    const { items } = bulkFailure('0 of 13 archived.', failed, (id) => `G-${id}`).failure;
    expect(items).toHaveLength(11);
    expect(items?.[0]).toBe('G-0: Locked.');
    expect(items?.[10]).toBe('and 3 more');
  });
});
