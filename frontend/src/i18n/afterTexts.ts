import { loadFirstKhmer, loadKhmerTexts } from './khmerTexts';
import { currentLanguage } from './translate';

/**
 * Loads a file of the app once the texts it may build while loading are there.
 * `early` is for the few files whose texts are in the first part (khmerParts.ts);
 * any other file waits for every text. In English nothing waits.
 */
export function afterTexts<T>(load: () => Promise<T>, early = false): Promise<T> {
  if (currentLanguage() !== 'km') return load();
  return (early ? loadFirstKhmer(true) : loadKhmerTexts()).then(load);
}
