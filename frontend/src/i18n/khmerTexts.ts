import { essentialKhmer } from './essentialKhmer';

/**
 * V100 (FR-100-12): the Khmer texts (km.ts) are files of their own, loaded
 * only when the language is Khmer. Until then only the few texts are known
 * that must work when those files, or everything else, cannot be loaded.
 *
 * The build cuts them in parts (khmerParts.ts), so that the app starts with
 * the texts of its first page. V158 (FR-158-07): the others are fetched when a
 * page needs them.
 */
const PARTS = {
  /** The sign-in page. */
  start: () => import('virtual:km-start'),
  /** The sign-in page, the menu and Today. */
  pages: () => import('virtual:km-pages'),
  /** The other pages most often opened. */
  often: () => import('virtual:km-often'),
  /** Everything else. */
  rest: () => import('virtual:km-rest'),
};

const texts: Record<string, string> = { ...essentialKhmer };
const asked = new Map<keyof typeof PARTS, Promise<void>>();
/** English texts that were shown because their Khmer was not there yet. */
const missed = new Set<string>();
let complete = false;
let tell: () => void = () => undefined;

export function khmerTexts() {
  return texts;
}

const KHMER_LETTERS = /[\u1780-\u17FF]/;
let fetching = false;
/** A text no part in hand has: the others are needed after all. Outside a screen's drawing, once at a time. */
function fetchMissed() {
  if (fetching || asked.size === 0) return;
  fetching = true;
  setTimeout(() => {
    loadKhmerTexts().catch(() => undefined).finally(() => { fetching = false; });
  }, 0);
}

/** The Khmer of one English text. What is not there yet is remembered, to be drawn again once it is. */
export function khmerFor(text: string): string | undefined {
  const khmer = texts[text];
  // A label built in Khmer is sometimes looked up again: nothing is missing then.
  if (khmer === undefined && !complete && !KHMER_LETTERS.test(text)) {
    missed.add(text);
    fetchMissed();
  }
  return khmer;
}

/** Calls back when texts arrive that were already shown in English. Returns the function that stops it. */
export function onLateKhmer(listener: () => void) {
  tell = listener;
  return () => { tell = () => undefined; };
}

/** Each part once; one that failed is asked for again the next time. */
function load(part: keyof typeof PARTS): Promise<void> {
  const known = asked.get(part);
  if (known) return known;
  const loading = PARTS[part]().then((file) => {
    Object.assign(texts, file.texts);
    const late = [...missed].filter((text) => texts[text] !== undefined);
    late.forEach((text) => missed.delete(text));
    if (late.length > 0) tell();
  });
  asked.set(part, loading);
  loading.catch(() => asked.delete(part));
  return loading;
}

/** What the first page needs, signed in or not. Texts built while modules load need them, so startUp.ts waits for this. */
export function loadFirstKhmer(signedIn: boolean): Promise<void> {
  return load(signedIn ? 'pages' : 'start');
}

/** What the pages most often opened need (`early` in lazyPart.tsx). */
export async function loadOftenKhmer(): Promise<void> {
  await Promise.all([load('pages'), load('often')]);
}

/** Every text. */
export async function loadKhmerTexts(): Promise<void> {
  await Promise.all([load('pages'), load('often'), load('rest')]);
  complete = true;
  missed.clear();
}
