import { beforeEach, describe, expect, it } from 'vitest';
import { languageToSave, markLanguageChosen, markLanguageSaved } from './languageChoice';
import { LANGUAGE_STORAGE_KEY, type Language } from './translate';

describe('languageChoice (V87 FR-87-01)', () => {
  beforeEach(() => localStorage.clear());

  it('has nothing left to send for the account that has the language, and still asks for another account', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'km');
    markLanguageChosen();
    expect(languageToSave(7)).toEqual({ language: 'km', onlyIfNone: false });
    markLanguageSaved(7, 'km');
    expect(languageToSave(7)).toBeNull();
    expect(languageToSave(8)).toEqual({ language: 'km', onlyIfNone: true });
  });

  it('writes back only a whole number and a known language', () => {
    markLanguageSaved('<b>' as unknown as number, 'km');
    expect(localStorage).toHaveLength(0);
    markLanguageSaved('7<b>' as unknown as number, '<i>' as Language);
    expect(Object.values({ ...localStorage })).toEqual(['7:en']);
  });
});
