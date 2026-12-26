import { essentialKhmer } from './essentialKhmer';

/**
 * V100 (FR-100-12): the Khmer texts (km.ts) are a file of their own, loaded
 * only when the language is Khmer. Until then only the few texts are known
 * that must work when that file, or everything else, cannot be loaded.
 */
let texts: Record<string, string> = essentialKhmer;

export function khmerTexts() {
  return texts;
}

/** Texts built while modules load need them, so startUp.ts waits for this before it loads the app. */
export async function loadKhmerTexts() {
  const { km } = await import('./km');
  texts = km;
}
