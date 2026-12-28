/**
 * V118 (FR-118-01): the random number of one save. A save that is sent again with its number makes no second record.
 */
export function newSaveNumber(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // Pages on plain http have no randomUUID.
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** An answer to a save that was made before: when, and whether the form was changed since (FR-118-06). */
export type AlreadySaved = { path: string; id: number; at: string };

const ALREADY_SAVED = 'vms:already-saved';

export function tellAlreadySaved(saved: AlreadySaved) {
  window.dispatchEvent(new CustomEvent<AlreadySaved>(ALREADY_SAVED, { detail: saved }));
}

export function onAlreadySaved(listener: (saved: AlreadySaved) => void) {
  const told = (event: Event) => listener((event as CustomEvent<AlreadySaved>).detail);
  window.addEventListener(ALREADY_SAVED, told);
  return () => window.removeEventListener(ALREADY_SAVED, told);
}

/** After this long, the same words are a new record and not a second press. */
const KEPT_MS = 10 * 60_000;

const unanswered = new Map<string, { number: string; until: number }>();

/**
 * For a create without a form of its own, such as a row that adds with Enter: the same words sent again after a lost
 * answer are the same save. An answer of any kind forgets the number.
 */
export function numberForWords(path: string, body: string) {
  const key = `${path} ${body}`;
  const kept = unanswered.get(key);
  const number = kept && kept.until > Date.now() ? kept.number : newSaveNumber();
  return {
    number,
    answered: () => unanswered.delete(key),
    notAnswered: () => unanswered.set(key, { number, until: Date.now() + KEPT_MS }),
  };
}

export function forgetSaveNumbers() {
  unanswered.clear();
}
