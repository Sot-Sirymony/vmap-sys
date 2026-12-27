import type { SharedReport } from '../types/vision';

const KEPT = 'vms-shared-report';

/** The language chosen in the address of a shared page, if there is one. */
export function chosenLanguage(): string | null {
  return new URLSearchParams(window.location.search).get('lang');
}

/**
 * V110 (FR-110-16): the texts of a page are chosen while it loads, so a report in the other language opens it once more.
 * The report goes along for that one step, so that the owner does not see two views for one reader.
 */
export function reopenIn(language: string, shareToken: string, shared: SharedReport) {
  try {
    sessionStorage.setItem(KEPT, JSON.stringify({ shareToken, shared }));
  } catch {
    // Without storage the page asks the server again.
  }
  window.location.replace(`?lang=${language}`);
}

/** The report the page had before it was opened once more. It is taken away at once. */
export function takeKept(shareToken: string): SharedReport | null {
  try {
    const raw = sessionStorage.getItem(KEPT);
    sessionStorage.removeItem(KEPT);
    const kept = raw ? (JSON.parse(raw) as { shareToken: string; shared: SharedReport }) : null;
    return kept?.shareToken === shareToken ? kept.shared : null;
  } catch {
    return null;
  }
}
