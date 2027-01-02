import { loadFirstKhmer, loadKhmerTexts } from './i18n/khmerTexts';
import { currentLanguage, openInEnglish } from './i18n/translate';
import { showStartProblem } from './startProblem';
import { wasSignedIn } from './utils/sessionKey';

const OTHER_TEXTS_AFTER = 3000;

/**
 * V100 (FR-100-12 to FR-100-14): what the first file does. Column names,
 * option lists and other texts are built while the app's modules load, so the
 * Khmer texts of the first page must be there before that; until then the page shows only the
 * loading sign of index.html.
 */
export async function startUp(root: HTMLElement) {
  document.documentElement.lang = currentLanguage();
  try {
    if (currentLanguage() === 'km') {
      await loadFirstKhmer(wasSignedIn()).catch(openInEnglish);
    }
    const app = import('./start');
    // Every page of a signed-in person needs the menu and top bar. Asked for here, their file arrives together with the
    // app instead of after it. When it fails, the app asks again and says so.
    if (wasSignedIn()) import('./components/layout/AppFrame').catch(() => undefined);
    const { startApp } = await app;
    startApp(root);
    // The other Khmer texts, once the files of the first page had the connection to themselves. A page that needs
    // them asks at once (afterTexts.ts), and asks again when this fails.
    if (currentLanguage() === 'km') setTimeout(() => { loadKhmerTexts().catch(() => undefined); }, OTHER_TEXTS_AFTER);
  } catch {
    showStartProblem(root);
  }
}
