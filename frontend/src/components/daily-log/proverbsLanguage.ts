import { useState } from 'react';
import type { ProverbLine } from '../../types/growth';

export type ProverbsLanguage = 'en' | 'km';

const KEY = 'vms.proverbsLanguage';

function stored(): ProverbsLanguage | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'en' || value === 'km' ? value : null;
  } catch {
    return null;
  }
}

/**
 * V137 (FR-137-03, D-137-2, D-137-3): the app's language until the person chooses; then their choice, kept on this
 * device and apart from the app's language. English while there is no Khmer text.
 */
export function useProverbsLanguage(app: ProverbsLanguage, hasKhmer: boolean): [ProverbsLanguage, (next: ProverbsLanguage) => void] {
  const [chosen, setChosen] = useState(stored);
  function choose(next: ProverbsLanguage) {
    setChosen(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private windows can refuse storage; the choice still lasts while the page is open.
    }
  }
  return [hasKhmer ? chosen ?? app : 'en', choose];
}

/** Whether the line on screen is, or covers, the chosen verse. */
export function coversVerse(line: ProverbLine, language: ProverbsLanguage, chosen: number | undefined): boolean {
  if (chosen === undefined) return false;
  if (language === 'km' && line.textKm && line.kmFrom !== undefined && line.kmTo !== undefined) {
    return chosen >= line.kmFrom && chosen <= line.kmTo;
  }
  return chosen === line.verse;
}
