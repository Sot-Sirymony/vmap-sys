import { LANGUAGE_STORAGE_KEY, type Language } from './translate';

/**
 * V87 (FR-87-01): what this browser still has to tell the account. The key is
 * there from the moment a person picks a language until the server has it, so a
 * save that failed is tried again at the next visit.
 */
const PENDING_KEY = 'vms.languagePending';
/** The account whose language this browser has already sent, with the language. */
const SAVED_KEY = 'vms.languageSaved';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function markLanguageChosen() {
  try {
    localStorage.setItem(PENDING_KEY, '1');
  } catch {
    // Private windows can refuse storage; the app still changes language.
  }
}

/** What to send for this account, or null when there is nothing to send. */
export function languageToSave(userId: number): { language: Language; onlyIfNone: boolean } | null {
  const chosen = read(LANGUAGE_STORAGE_KEY);
  if (chosen !== 'en' && chosen !== 'km') return null;
  if (read(PENDING_KEY)) return { language: chosen, onlyIfNone: false };
  // Chosen before V87, or by someone else on this browser: it never replaces a language the account already has.
  return read(SAVED_KEY) === `${userId}:${chosen}` ? null : { language: chosen, onlyIfNone: true };
}

/** Both values can come from this browser's storage, so only a whole number and a known language are written back. */
export function markLanguageSaved(userId: number, language: Language) {
  const account = Number.parseInt(String(userId), 10);
  const known: Language = language === 'km' ? 'km' : 'en';
  try {
    localStorage.removeItem(PENDING_KEY);
    if (Number.isSafeInteger(account)) localStorage.setItem(SAVED_KEY, `${account}:${known}`);
  } catch {
    // It is sent again at the next visit, which changes nothing.
  }
}
