/** Navigation state for a filter that is part of the path, such as the dream picker of the Vision Map. */
export const KEEP_FOCUS = { keepFocus: true };

export function keepsFocus(state: unknown): boolean {
  return Boolean((state as { keepFocus?: boolean } | null)?.keepFocus);
}

/** How long a page may take to show its heading before the focus is left where it is. */
const SETTLE_MS = 10_000;

const PERSON_ACTS = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const;

/** The first heading of the page that can be seen, or the page itself while there is none. */
export function pageTarget(): HTMLElement | null {
  const main = document.querySelector<HTMLElement>('main');
  const headings = main?.querySelectorAll<HTMLElement>('h1') ?? [];
  return Array.from(headings).find((heading) => !heading.closest('[hidden], [aria-hidden="true"]')) ?? main;
}

/** Focus for reading, not for acting: reached by script only, and without a frame around it (FR-101-06). */
export function focusQuietly(element: HTMLElement) {
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  element.style.outline = 'none';
  element.focus({ preventScroll: true });
}

/** The page, a dialog or a menu put the focus somewhere itself after the change of page. */
function chosenByPage(active: Element | null, before: Element | null): boolean {
  if (!active || active === document.body || active === before) return false;
  if (active.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]')) return true;
  return Boolean(active.closest('main')) && active.tagName !== 'MAIN' && active.tagName !== 'H1';
}

/**
 * FR-101-06, FR-101-07: after a change of page, moves the focus to the main
 * heading and, going back, the page to where the person was. A page may still
 * be loading, so both are tried again as it grows, until the person presses a
 * key, clicks or scrolls. Returns the function that stops it.
 */
export function settlePage(before: Element | null, scrollTo: number | null): () => void {
  let scrolled = scrollTo === null;

  const settle = () => {
    const active = document.activeElement;
    const target = pageTarget();
    if (target && active !== target && !chosenByPage(active, before)) focusQuietly(target);
    if (!scrolled && scrollTo !== null) {
      window.scrollTo(0, scrollTo);
      scrolled = Math.abs(window.scrollY - scrollTo) < 2;
    }
  };

  const observer = new MutationObserver(settle);
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    document.removeEventListener('focusin', settle);
    PERSON_ACTS.forEach((name) => window.removeEventListener(name, stop, true));
  };
  const timer = window.setTimeout(stop, SETTLE_MS);
  // A menu or drawer that closes gives the focus back to its button; the page still comes first.
  document.addEventListener('focusin', settle);
  observer.observe(document.body, { childList: true, subtree: true });
  PERSON_ACTS.forEach((name) => window.addEventListener(name, stop, { capture: true, passive: true }));
  settle();
  return stop;
}
