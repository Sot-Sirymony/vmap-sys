import { useState } from 'react';
import { loadKhmerTexts } from '../i18n/khmerTexts';
import { currentLanguage, translate, type Language } from '../i18n/translate';

/** One text of a message, in the message's language and not necessarily the app's. */
export type Say = (text: string, values?: Record<string, string | number>) => string;

/** V106 (FR-106-33, D-106-6): the language a message is written in; the app's own until the person chooses. */
export function useMessageLanguage() {
  const [language, setLanguage] = useState<Language>(currentLanguage);
  const say: Say = (text, values) => translate(language, text, values);
  async function choose(next: Language) {
    // In an English app the Khmer texts are not loaded yet.
    if (next === 'km') {
      await loadKhmerTexts();
    }
    setLanguage(next);
  }
  return { language, say, choose };
}
