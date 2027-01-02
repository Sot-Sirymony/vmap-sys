import { loadFirstKhmer, loadKhmerTexts, loadOftenKhmer } from './khmerTexts';
import { currentLanguage } from './translate';

/**
 * Loads a file of the app once the texts it may build while loading are there.
 * `early` is for the few files named in khmerParts.ts: `first` needs only the first
 * part, the other often opened pages a second one; any other file waits for every
 * text. In English nothing waits.
 */
export function afterTexts<T>(load: () => Promise<T>, early: boolean | 'first' = false): Promise<T> {
  if (currentLanguage() !== 'km') return load();
  let texts: Promise<void>;
  if (early === 'first') texts = loadFirstKhmer(true);
  else texts = early ? loadOftenKhmer() : loadKhmerTexts();
  return texts.then(load);
}
