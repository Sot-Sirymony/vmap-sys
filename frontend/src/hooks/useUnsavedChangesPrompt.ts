import { useEffect, useRef } from 'react';
import { claimUnsaved } from '../utils/unsavedWork';

/**
 * V51 FR-51-12, NFR-51-02: while `dirty`, closing or reloading the tab asks
 * first (the browser's own dialog), and so does following a link inside the
 * app (window.confirm with `message`). The app uses a plain BrowserRouter, so
 * links are caught on the page; returns `confirmLeave` for the page's own
 * navigate() calls.
 */
export function useUnsavedChangesPrompt(dirty: boolean, message: string) {
  const state = useRef({ dirty, message });
  state.current = { dirty, message };

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!state.current.dirty) return;
      event.preventDefault();
      // Older browsers need returnValue set to show the dialog.
      event.returnValue = '';
    }
    function click(event: MouseEvent) {
      if (!state.current.dirty || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm(state.current.message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    // V100 (BR-100-2): a new release does not reload the page either.
    const endClaim = claimUnsaved(() => state.current.dirty);
    return () => {
      endClaim();
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, []);

  return function confirmLeave() {
    return !state.current.dirty || window.confirm(state.current.message);
  };
}
