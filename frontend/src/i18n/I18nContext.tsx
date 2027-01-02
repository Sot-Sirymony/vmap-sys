import { createContext, Fragment, useContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getUiTextOverrides } from '../api/uiTextApi';
import { loadKhmerTexts, onLateKhmer } from './khmerTexts';
import { markLanguageChosen, markLanguageShown } from './languageChoice';
import { changeLanguageHere, currentLanguage, LANGUAGE_STORAGE_KEY, setCurrentLanguage, setOverrides, translate, type Language } from './translate';

export { translate, type Language } from './translate';

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  /**
   * V114 (FR-114-02): changes the open page at once and keeps what is typed. For the pages before sign-in and Allow
   * Claude, which build no text while loading. False: the Khmer texts could not be loaded and nothing changed.
   */
  changeHere: (language: Language) => Promise<boolean>;
  t: (text: string, values?: Record<string, string | number>) => string;
  /** Changes when admin text changes or late Khmer texts arrive, so consumers re-render. */
  overridesVersion: number;
};

// A usable default rather than null, so a component rendered without the
// provider simply shows English.
const I18nContext = createContext<I18nValue>({
  language: 'en',
  setLanguage: () => undefined,
  changeHere: () => Promise.resolve(false),
  t: (text, values) => translate('en', text, values),
  overridesVersion: 0,
});

/** NFR-03: the chosen language, remembered per device. English text is the key. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(currentLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // FR-20: fetch the admin's text changes. Components re-render with them now;
  // text built when modules loaded picks them up from the cache on the next load.
  const [overridesVersion, setOverridesVersion] = useState(0);
  const [treeKey, setTreeKey] = useState(0);
  // After a change on the open page the tree is not built again: that would empty the form.
  const changedHere = useRef(false);
  useEffect(() => {
    let cancelled = false;
    getUiTextOverrides(language)
      .then((next) => {
        if (!cancelled && setOverrides(next)) {
          setOverridesVersion((version) => version + 1);
          if (!changedHere.current) setTreeKey((key) => key + 1);
        }
      })
      .catch(() => {
        // Keep the cached changes; the defaults are still correct text.
      });
    return () => {
      cancelled = true;
    };
  }, [language]);

  // Some Khmer texts arrive after the first page opened; what it already showed in English is drawn again.
  useEffect(() => onLateKhmer(() => setOverridesVersion((version) => version + 1)), []);

  const changeHere = useCallback(async (next: Language) => {
    if (next === 'km') {
      try {
        await loadKhmerTexts();
      } catch {
        return false;
      }
    }
    changedHere.current = true;
    changeLanguageHere(next);
    markLanguageShown(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      markLanguageChosen();
    } catch {
      // Private windows can refuse storage; the choice still lasts this page view.
    }
    setLanguageState(next);
    return true;
  }, []);

  const value = useMemo<I18nValue>(() => ({
    language,
    setLanguage: (next) => {
      if (next === language) {
        return;
      }
      setCurrentLanguage(next);
      markLanguageShown(next, true);
      setLanguageState(next);
      let stored = false;
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
        markLanguageChosen();
        stored = true;
      } catch {
        // Private windows can refuse storage; the choice still lasts this page view.
      }
      // Text built when modules load (column headers, option lists) only
      // changes on a fresh load. Without storage a reload would lose the choice.
      if (stored && import.meta.env.MODE !== 'test') {
        window.location.reload();
      }
    },
    changeHere,
    t: (text, values) => translate(language, text, values),
    overridesVersion,
  }), [language, overridesVersion, changeHere]);

  // Text from tr() outside React state only redraws on a remount, so the tree
  // remounts when changes arrive that the cache did not already have.
  return (
    <I18nContext.Provider value={value}>
      <Fragment key={treeKey}>{children}</Fragment>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
