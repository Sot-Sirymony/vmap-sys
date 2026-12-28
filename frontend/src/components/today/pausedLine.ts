/** V112 (FR-112-30): the line about paused dreams shows on one day, then rests for a week (this device). */
const KEY = 'vm.today.pausedLine';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function showPausedLine(today: string): boolean {
  try {
    const shown = localStorage.getItem(KEY);
    if (shown === today) return true;
    if (shown && Date.parse(today) - Date.parse(shown) < WEEK_MS) return false;
    localStorage.setItem(KEY, today);
  } catch {
    // Without storage the line simply shows.
  }
  return true;
}
