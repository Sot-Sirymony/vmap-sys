import { englishFor } from './englishPlurals';
import { khmerTexts } from './khmerTexts';

export type Language = 'en' | 'km';

export const LANGUAGE_STORAGE_KEY = 'vms.language';

/**
 * V108 (FR-108-24): a shared plan is read by someone who may never have opened the app, so it follows the choice in
 * its own address, then a language picked in the app on this browser, then the language of the browser.
 * V110 (FR-110-16): so does a shared report, which puts its own language in the address when none was chosen.
 */
function sharedPlanLanguage(stored: string | null): Language | null {
  if (!/^\/shared(-report)?\//.test(window.location.pathname)) return null;
  const known = [new URLSearchParams(window.location.search).get('lang'), stored, ...navigator.languages]
    .map((language) => language?.slice(0, 2).toLowerCase()).find((language) => language === 'km' || language === 'en');
  return known === 'km' ? 'km' : 'en';
}

/** The language chosen in this browser, or null when nobody chose one here. */
export function chosenLanguage(): Language | null {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return stored === 'km' || stored === 'en' ? stored : null;
  } catch {
    // Without storage the language is not remembered.
    return null;
  }
}

/** V114 (FR-114-03, D-114-2): a first visit opens in Khmer when the browser prefers Khmer to English. A guess, never saved. */
function browserLanguage(): Language {
  const first = navigator.languages.map((language) => language.slice(0, 2).toLowerCase())
    .find((language) => language === 'km' || language === 'en');
  return first === 'km' ? 'km' : 'en';
}

export function storedLanguage(): Language {
  const chosen = chosenLanguage();
  return sharedPlanLanguage(chosen) ?? chosen ?? browserLanguage();
}

// Read once at load. Changing language reloads the page (see I18nProvider), so
// text built when a module loads, such as column and option lists, is in the
// right language too.
let current: Language = storedLanguage();

export function currentLanguage(): Language {
  return current;
}

export function setCurrentLanguage(language: Language) {
  current = language;
}

/** V114 (FR-114-02): the next language on the open page, without loading the page again. */
export function changeLanguageHere(language: Language) {
  current = language;
  overrides = storedOverrides(language);
}

let khmerMissing = false;

/** V100 (FR-100-14): Khmer was chosen but its texts could not be loaded, so this page view is in English. */
export function openInEnglish() {
  khmerMissing = true;
  current = 'en';
  overrides = storedOverrides('en');
}

export function khmerCouldNotLoad() {
  return khmerMissing;
}

// Server text with numbers inside (PlanStatusService, ProgressMetricsService).
// Each pattern maps to a km.ts key, with the captured numbers as its values.
const SERVER_PATTERNS: [RegExp, string, string[]][] = [
  // V94 (AC-94-16): the date rules a dream, goal or step form can be refused with.
  [/^This dream's target date \((.+?)\) is earlier than one of its goals' target date \((.+?)\)\. Move .+$/,
    "This dream's target date ({date}) is earlier than one of its goals' target date ({child}). Move the dream's date later, adjust the goal, or switch this dream to a fixed top-down deadline.", ['date', 'child']],
  [/^This goal's target date \((.+?)\) is earlier than one of its steps' target date \((.+?)\)\. Move .+$/,
    "This goal's target date ({date}) is earlier than one of its steps' target date ({child}). Move the goal's date later, adjust the step, or switch this goal to a fixed top-down deadline.", ['date', 'child']],
  [/^This step's target date \((.+?)\) is earlier than one of its tasks' due date \((.+?)\)\. Move .+$/,
    "This step's target date ({date}) is earlier than one of its tasks' due date ({child}). Move the step's date later or adjust the task.", ['date', 'child']],
  // V15 (AH-FR-14): the rule's reason for which module next.
  [/^Your latest assessment scored (.+) (\d) of 5, and this module works on it\.$/,
    'Your latest assessment scored {chain} {score} of 5, and this module works on it.', ['chain', 'score']],
  [/^(\d+) goals? in place\.$/, '{count} goal(s) in place.', ['count']],
  // V35 (D-35-6): the plan checklist's Inner blockers row.
  [/^(\d+) inner blockers? named\.$/, '{count} inner blocker(s) named.', ['count']],
  [/^(\d+) steps? in place\.$/, '{count} step(s) in place.', ['count']],
  [/^(\d+) goals? still without steps\.$/, '{count} goal(s) still without steps.', ['count']],
  [/^(\d+) steps? still without a date\.$/, '{count} step(s) still without a date.', ['count']],
  // V8.1 BR-63: the Strengths and Gaps stage on the Plan page.
  [/^(\d+) important gaps? still without a way to cover it\.$/, '{count} important gap(s) still without a way to cover it.', ['count']],
  [/^\+(\d+)% from your baseline$/, '+{percent}% from your baseline', ['percent']],
  [/^(\d+)% or more of the last 7 days' steps$/, "{percent}% or more of the last 7 days' steps", ['percent']],
  [/^(\d+) of (\d+) \((\d+)%\)$/, '{done} of {total} ({percent}%)', ['done', 'total', 'percent']],
  // V9 (AI-FR-19): risk signals from CoachRiskSignals.
  [/^Finished (\d+) item(?:s|\(s\))? this week, down from (\d+) the week before\.$/,
    'Finished {now} item(s) this week, down from {before} the week before.', ['now', 'before']],
  [/^(\d+) step(?:s|\(s\))? overdue again after being given a new date\.$/, '{count} step(s) overdue again after being given a new date.', ['count']],
  [/^(\d+) items overdue\.$/, '{count} items overdue.', ['count']],
  [/^Attitude averaged ([\d.]+) this week, down from ([\d.]+)\.$/, 'Attitude averaged {now} this week, down from {before}.', ['now', 'before']],
  [/^Attitude averaged ([\d.]+) of 5 this week\.$/, 'Attitude averaged {score} of 5 this week.', ['score']],
  // V114 (FR-114-09): the limits on tries, with the minutes to wait.
  [/^Too many sign-in attempts for this email\. Try again in (\d+) minutes?, or reset your password\.$/,
    'Too many sign-in attempts for this email. Try again in {count} minute(s), or reset your password.', ['count']],
  [/^Too many sign-in attempts from this network\. Try again in (\d+) minutes?\.$/,
    'Too many sign-in attempts from this network. Try again in {count} minute(s).', ['count']],
  // V31 (BRD 31): plan check rules from PlanRuleService.
  [/^This draft has (\d+) new goals\. Five or fewer keeps the dream focused\.$/,
    'This draft has {count} new goals. Five or fewer keeps the dream focused.', ['count']],
  [/^(\d+) suggested step(?:s|\(s\))? or task(?:s|\(s\))? (?:is|are) kept exactly as the AI wrote (?:it|them)\.$/,
    '{count} suggested step(s) or task(s) are kept exactly as the AI wrote them.', ['count']],
  // V113 (FR-113-11): the draft's AI requests are used up, from PlanSessionGuard.
  [/^This draft has used its (\d+) AI requests\. Go on with the questions here\.$/,
    'This draft has used its {limit} AI requests. Go on with the questions here.', ['limit']],
];

// FR-20: interface text an admin changed, for the current language. Cached on
// the device so text built at load is right on the next load; I18nProvider
// refreshes the cache from the server each time the app starts.
const OVERRIDES_STORAGE_PREFIX = 'vms.uiText.';
let overrides: Record<string, string> = storedOverrides(current);

// The longest admin change the server accepts (UiTextOverrideRequest).
const MAX_OVERRIDE_LENGTH = 1000;

/**
 * Only plain text entries: anything else in storage, or from the server, is
 * dropped, so a tampered or old value cannot change what the interface shows
 * in unexpected ways.
 */
export function cleanOverrides(value: unknown): Record<string, string> {
  const clean: Record<string, string> = {};
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return clean;
  }
  for (const [key, text] of Object.entries(value)) {
    if (typeof text === 'string' && text.length <= MAX_OVERRIDE_LENGTH && key.length <= MAX_OVERRIDE_LENGTH) {
      clean[key] = text;
    }
  }
  return clean;
}

function storedOverrides(language: Language): Record<string, string> {
  try {
    return cleanOverrides(JSON.parse(localStorage.getItem(OVERRIDES_STORAGE_PREFIX + language) ?? '{}'));
  } catch {
    return {};
  }
}

/** Replaces the admin changes in use, and remembers them for the next load. Reports whether anything changed. */
export function setOverrides(given: Record<string, string>): boolean {
  const next = cleanOverrides(given);
  const changed = JSON.stringify(next) !== JSON.stringify(overrides);
  overrides = next;
  try {
    localStorage.setItem(OVERRIDES_STORAGE_PREFIX + current, JSON.stringify(next));
  } catch {
    // Without storage the changes still apply for this page view.
  }
  return changed;
}

/** The text to show for one key: an admin change first, then Khmer from km.ts (see khmerTexts.ts), then the English itself. */
function textFor(language: Language, key: string): string | undefined {
  if (language === current && overrides[key] !== undefined) {
    return overrides[key];
  }
  if (language === 'km') {
    return khmerTexts()[key];
  }
  return language === 'en' ? key : undefined;
}

function lookup(language: Language, text: string, values?: Record<string, string | number>): [string, Record<string, string | number> | undefined] {
  const direct = language === current ? overrides[text] : undefined;
  if (direct !== undefined || (language === 'km' && khmerTexts()[text] !== undefined)) {
    return [textFor(language, text) ?? text, values];
  }
  for (const [pattern, key, names] of SERVER_PATTERNS) {
    const match = pattern.exec(text);
    const template = match ? textFor(language, key) : undefined;
    // V102: a text the server sent before it knew plurals, "2 step(s) ...", gets the right word in English too.
    if (match && template !== undefined && (template !== key || text.includes('(s)'))) {
      return [template, Object.fromEntries(names.map((name, index) => [name, match[index + 1]]))];
    }
  }
  return [text, values];
}

/** V114 (FR-114-10): whether the text, such as a message of the server, has its own words in this language. */
export function hasTextFor(language: Language, text: string) {
  return language === 'en' || lookup(language, text)[0] !== text;
}

export function translate(language: Language, text: string, values?: Record<string, string | number>) {
  const [template, filled] = lookup(language, text, values);
  if (!filled) {
    return template;
  }
  return (language === 'en' ? englishFor(template, filled) : template).replace(/\{(\w+)\}/g, (match, key: string) => (key in filled ? String(filled[key]) : match));
}

/**
 * NFR-03: translate English UI text into the current language. Usable anywhere,
 * including outside components; English text is the key and is the fallback.
 */
export function tr(text: string, values?: Record<string, string | number>) {
  return translate(current, text, values);
}
