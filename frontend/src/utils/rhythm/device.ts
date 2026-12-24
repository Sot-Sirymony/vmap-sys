/**
 * V92 (FR-92-23, FR-92-24, AC-92-16): the behaviour check works on a computer
 * with a keyboard and mouse. On phones, browsers do not report on-screen keys
 * reliably, so nothing is measured there.
 */
export function hasKeyboardAndMouse(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(pointer: fine)').matches;
}
