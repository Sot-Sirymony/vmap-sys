import { chosenLanguage, LANGUAGE_STORAGE_KEY, storedLanguage, type Language } from './translate';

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

/** What this page view was opened in. Texts built while modules load are in it until the next load. */
let openedIn = storedLanguage();
/** What the open page is in: the same, until the switch changes it without a new load. */
let shownIn = openedIn;
/** The kinds of signed-in page that were already shown to this person, so none is taken away later. */
const entered = new Set<'frame' | 'page'>();

/** The switch changed the open page. `reloaded`: the whole page is loaded again right after. */
export function markLanguageShown(language: Language, reloaded = false) {
  shownIn = language;
  if (reloaded) openedIn = language;
}

/**
 * V114 (FR-114-04 to FR-114-06, D-114-3): which language counts after sign-in. A press on the switch in this browser
 * since the last sign-out comes first and is saved (LanguageSync); then the language of the account; an account
 * without one gets the language the person is using. Undefined: the server did not say.
 */
export function adoptAccountLanguage(userId: number, account: string | null | undefined) {
  if (account === undefined || read(PENDING_KEY)) return;
  const known = account === 'km' || account === 'en' ? account : null;
  if (known && known === chosenLanguage()) {
    markLanguageSaved(userId, known);
    return;
  }
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, known ?? shownIn);
  } catch {
    // Private windows can refuse storage; VMS goes on in the present language (FR-114-08).
    return;
  }
  if (known) markLanguageSaved(userId, known);
}

/**
 * FR-114-04: true when the page has to load once more before the first signed-in page. `frame`: a page with the menu,
 * whose column and option names are built while loading. The language must be in storage, or a load would change nothing.
 */
export function needsLoadForLanguage(kind: 'frame' | 'page'): boolean {
  if (entered.has(kind)) return false;
  const wanted = chosenLanguage();
  if (wanted && wanted !== (kind === 'frame' ? openedIn : shownIn)) return true;
  entered.add(kind);
  return false;
}

/**
 * FR-114-07: after signing out the page stays as it is, and the next person gets the language of their own account.
 * A session that ended by itself is no sign-out: a press that is not saved yet still counts.
 */
export function forgetLanguageChoice(signedOut: boolean) {
  entered.clear();
  if (!signedOut) return;
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing to forget.
  }
}

/** For tests: a new page view. */
export function resetLanguageView() {
  openedIn = storedLanguage();
  shownIn = openedIn;
  entered.clear();
}
