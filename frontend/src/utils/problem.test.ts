import { afterEach, describe, expect, it } from 'vitest';
import { ApiError } from '../api/apiClient';
import { setCurrentLanguage } from '../i18n/translate';
import { NOT_REACHED, problemText } from './problem';

const failed = (error: unknown) => problemText({ error, fallback: 'Could not check the code.' });
const KHMER_FALLBACK = 'មិនអាចពិនិត្យលេខកូដបានទេ។';

describe('problemText (V114 FR-114-10)', () => {
  afterEach(() => setCurrentLanguage('en'));

  it('never shows the words of the browser when VMS cannot be reached', () => {
    const errors = [new TypeError('Failed to fetch'), new ApiError('<html>502</html>', 502, undefined, undefined, undefined, undefined, { bare: true })];
    errors.forEach((error) => expect(failed(error)).toEqual({ text: NOT_REACHED }));
    setCurrentLanguage('km');
    errors.forEach((error) => expect(failed(error).text).toContain('មិនអាចភ្ជាប់ទៅ Vision Map បានទេ'));
  });

  it('shows the message of the server in Khmer, also one with a number', () => {
    const wait = new ApiError('Too many sign-in attempts from this network. Try again in 12 minutes.', 429);
    expect(failed(wait).text).toBe('Too many sign-in attempts from this network. Try again in 12 minutes.');
    setCurrentLanguage('km');
    expect(failed(wait)).toEqual({ text: expect.stringContaining('12 នាទី') });
    expect(failed(new ApiError('Invalid email or password.', 401))).toEqual({ text: 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។' });
  });

  it('puts a Khmer sentence for what failed before a message it does not know', () => {
    setCurrentLanguage('km');
    expect(failed(new ApiError('Something brand new.', 400))).toEqual({ text: expect.stringContaining(KHMER_FALLBACK), original: 'Something brand new.' });
  });

  it('keeps the reference of a fault, in the language of the page', () => {
    const fault = new ApiError('x', 500, undefined, undefined, undefined, undefined,
      { reference: 'AB12', serverMessage: 'Something went wrong on our side. If it keeps happening, report it with the reference.' });
    expect(failed(fault).text).toContain('(Reference: AB12)');
    setCurrentLanguage('km');
    expect(failed(fault).text).toContain('AB12');
    expect(failed(fault).original).toBeUndefined();
  });

  it('does not show what a program says to a program', () => {
    expect(failed(new DOMException('The operation was aborted', 'AbortError'))).toEqual({ text: 'Could not check the code.' });
    expect(failed(new ApiError('Request failed with status 404', 404, undefined, undefined, undefined, undefined, { bare: true })))
      .toEqual({ text: 'Could not check the code.' });
  });
});
