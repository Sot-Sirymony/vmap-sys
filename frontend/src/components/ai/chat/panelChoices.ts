import { useEffect, useState } from 'react';

const WIDE_KEY = 'vms.assistant.wide';

/** V132 (FR-132-02): whether the person widened the panel, remembered on this device. */
export function useWidePanel(): [boolean, (wide: boolean) => void] {
  const [wide, setWide] = useState(() => {
    try {
      return window.localStorage.getItem(WIDE_KEY) === 'yes';
    } catch {
      return false;
    }
  });
  function choose(next: boolean) {
    setWide(next);
    try {
      window.localStorage.setItem(WIDE_KEY, next ? 'yes' : 'no');
    } catch {
      // Storage is blocked: the choice lasts until the page reloads.
    }
  }
  return [wide, choose];
}

/**
 * V132 (FR-132-03): some phones lay the keyboard over the page without making it smaller. The panel then takes the
 * height that is left, so the message box stays above the keyboard.
 */
export function useKeyboardSpace(active: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return undefined;
    const root = document.documentElement;
    function fit() {
      if (!view) return;
      root.style.setProperty('--assistant-view-height', `${Math.round(view.height)}px`);
      root.style.setProperty('--assistant-view-top', `${Math.round(view.offsetTop)}px`);
    }
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      root.style.removeProperty('--assistant-view-height');
      root.style.removeProperty('--assistant-view-top');
    };
  }, [active]);
}
