import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  adoptAccountLanguage, forgetLanguageChoice, languageToSave, markLanguageChosen, markLanguageSaved, markLanguageShown,
  needsLoadForLanguage, resetLanguageView,
} from './languageChoice';
import { LANGUAGE_STORAGE_KEY, storedLanguage, type Language } from './translate';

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

  it('still sends a language that was picked while the one before it was being saved (V114)', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'km');
    markLanguageChosen();
    markLanguageSaved(7, 'en');
    expect(languageToSave(7)).toEqual({ language: 'km', onlyIfNone: false });
    markLanguageSaved(7, 'km');
    expect(languageToSave(7)).toBeNull();
  });

  it('writes back only a whole number and a known language', () => {
    markLanguageSaved('<b>' as unknown as number, 'km');
    expect(localStorage).toHaveLength(0);
    markLanguageSaved('7<b>' as unknown as number, '<i>' as Language);
    expect(Object.values({ ...localStorage })).toEqual(['7:en']);
  });
});

const browserSpeaks = (...languages: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
const kept = () => localStorage.getItem(LANGUAGE_STORAGE_KEY);

describe('the language of a first visit (V114 D-114-2)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each<[string[], Language]>([
    [['km-KH', 'en-US'], 'km'], [['fr', 'km'], 'km'], [['en-US', 'km'], 'en'], [['fr-FR'], 'en'], [[], 'en'],
  ])('a browser that asks for %s opens in %s, and nothing is saved', (languages, expected) => {
    browserSpeaks(...languages);
    expect(storedLanguage()).toBe(expected);
    expect(localStorage).toHaveLength(0);
    expect(languageToSave(7)).toBeNull();
  });

  it('never puts the guess in place of a choice', () => {
    browserSpeaks('km');
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    expect(storedLanguage()).toBe('en');
  });
});

describe('the language after sign-in (V114 D-114-3)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    browserSpeaks('en-US');
    resetLanguageView();
  });
  afterEach(() => vi.restoreAllMocks());

  it('is the language of the account, with one more load before the first page', () => {
    adoptAccountLanguage(7, 'km');
    expect(kept()).toBe('km');
    expect(languageToSave(7)).toBeNull();
    expect(needsLoadForLanguage('frame')).toBe(true);
    // The page loaded again.
    resetLanguageView();
    expect(needsLoadForLanguage('frame')).toBe(false);
  });

  it('loads once and no more when something puts another language back at every load', () => {
    const load = () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
      resetLanguageView();
      adoptAccountLanguage(7, 'km');
    };
    load();
    expect(needsLoadForLanguage('page')).toBe(true);
    // Asked again before the load starts.
    expect(needsLoadForLanguage('page')).toBe(true);
    load();
    expect(needsLoadForLanguage('page')).toBe(false);
    expect(needsLoadForLanguage('frame')).toBe(false);

    // Once a page is in the right language, a later person can get another load.
    resetLanguageView();
    expect(needsLoadForLanguage('page')).toBe(false);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    resetLanguageView();
    adoptAccountLanguage(8, 'km');
    expect(needsLoadForLanguage('page')).toBe(true);
  });

  it('is the one the person pressed since the last sign-out, and that one is saved', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    markLanguageChosen();
    adoptAccountLanguage(7, 'km');
    expect(kept()).toBe('en');
    expect(languageToSave(7)).toEqual({ language: 'en', onlyIfNone: false });
    expect(needsLoadForLanguage('frame')).toBe(false);
  });

  it('is the one in use when the account has none, and the account gets it', () => {
    browserSpeaks('km');
    resetLanguageView();
    adoptAccountLanguage(7, null);
    expect(kept()).toBe('km');
    expect(languageToSave(7)).toEqual({ language: 'km', onlyIfNone: true });
    expect(needsLoadForLanguage('frame')).toBe(false);
  });

  it('stays as it is when the server does not say, or storage is refused', () => {
    adoptAccountLanguage(7, undefined);
    expect(localStorage).toHaveLength(0);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('refused'); });
    adoptAccountLanguage(7, 'km');
    expect(needsLoadForLanguage('frame')).toBe(false);
  });

  it('is that of the next person after a sign-out, but a session that ended by itself keeps a press', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    markLanguageChosen();
    forgetLanguageChoice(false);
    adoptAccountLanguage(7, 'km');
    expect(kept()).toBe('en');
    forgetLanguageChoice(true);
    adoptAccountLanguage(8, 'km');
    expect(kept()).toBe('km');
  });

  it('changes on Allow Claude without a load, and loads before the pages with the menu', () => {
    markLanguageShown('km');
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'km');
    expect(needsLoadForLanguage('page')).toBe(false);
    expect(needsLoadForLanguage('frame')).toBe(true);
  });

  it('never takes a page away that is already open', () => {
    expect(needsLoadForLanguage('frame')).toBe(false);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'km');
    expect(needsLoadForLanguage('frame')).toBe(false);
  });
});
