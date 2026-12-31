import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { UNSAFE_LocationContext as LocationContext, UNSAFE_NavigationContext as NavigationContext, type To } from 'react-router';
import { LeaveQuestion } from '../components/common/LeaveQuestion';
import { claimUnsaved, guardBack } from '../utils/unsavedWork';

type Asked = { message: string; proceed: () => void };

/** The question itself, for something that closes a form on the page or a window. `ask(null, …)` goes on at once. */
export function useLeaveQuestion(save?: () => Promise<boolean>): { ask: (message: string | null, proceed: () => void) => void; question: ReactNode } {
  const [asked, setAsked] = useState<Asked | null>(null);
  const ask = useCallback((message: string | null, proceed: () => void) => {
    if (message) setAsked({ message, proceed });
    else proceed();
  }, []);
  const question = asked && (
    <LeaveQuestion message={asked.message} onStay={() => setAsked(null)}
      onLeave={() => {
        setAsked(null);
        asked.proceed();
      }}
      onSave={save && (() => {
        const { proceed } = asked;
        setAsked(null);
        // A save that fails keeps the person on the page, which says what went wrong.
        void save().then((saved) => {
          if (saved) proceed();
        });
      })} />
  );
  return { ask, question };
}

/** Where this page stands in the browser history, as the router counts it. */
function historyPlace(): number | null {
  const place = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof place === 'number' ? place : null;
}

function pathOf(to: To): string {
  const path = typeof to === 'string' ? to : to.pathname;
  return path ? new URL(path, window.location.href).pathname : '';
}

/**
 * V51 FR-51-12, V119 FR-119-01: while `message` says what is not saved, every way to another page asks first: a link, the
 * menu, search and Back in a window of the app, closing or reloading the tab in the browser's own. Changes of the address
 * on the same page, such as a tab or a filter, go on.
 *
 * The app uses a plain BrowserRouter, which has no way to stop a change of page, so the router's own navigator is held while
 * the page is open. `ask` puts the same question before something the page does itself. Render `question` on the page.
 * V146: with `save`, the question also offers to save and leave.
 */
export function useUnsavedChangesPrompt(message: string | null, save?: () => Promise<boolean>) {
  const { ask: askFirst, question } = useLeaveQuestion(save);
  const current = useRef(message);
  /** The person has agreed to leave, and the page still has something to do before it goes. */
  const released = useRef(false);
  current.current = released.current ? null : message;
  useEffect(() => {
    released.current = false;
    current.current = message;
  }, [message]);
  const navigator = useContext(NavigationContext)?.navigator;
  const page = useContext(LocationContext)?.location?.pathname ?? window.location.pathname;

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!current.current) return;
      event.preventDefault();
      // Older browsers need returnValue set to show the dialog.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    // V100 (BR-100-2): a new release does not reload the page either.
    const endClaim = claimUnsaved(() => current.current !== null);
    return () => {
      endClaim();
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, []);

  useEffect(() => {
    if (!navigator) return undefined;
    const { push, replace } = navigator;
    const guarded = (go: typeof push): typeof push => (to, state, options) => {
      const target = pathOf(to);
      askFirst(target && target !== page ? current.current : null, () => go.call(navigator, to, state, options));
    };
    navigator.push = guarded(push);
    navigator.replace = guarded(replace);
    return () => {
      navigator.push = push;
      navigator.replace = replace;
    };
  }, [navigator, askFirst, page]);

  // Back and Forward: the browser has already moved when it says so, so the page goes back to where it was and asks.
  useEffect(() => {
    let place = historyPlace();
    /** What the next move is: ours, back to this page, or the one the person allowed. */
    let expected: 'return' | 'leave' | null = null;
    const onPop = (event: PopStateEvent) => {
      if (expected === 'return') {
        expected = null;
        event.stopImmediatePropagation();
        return;
      }
      if (expected === 'leave' || !current.current || window.location.pathname === page) {
        expected = null;
        place = historyPlace();
        return;
      }
      event.stopImmediatePropagation();
      const next = historyPlace();
      const moved = next !== null && place !== null && next !== place ? next - place : -1;
      expected = 'return';
      window.history.go(-moved);
      askFirst(current.current, () => {
        expected = 'leave';
        window.history.go(moved);
      });
    };
    return guardBack(onPop);
  }, [askFirst, page]);

  const ask = useCallback((proceed: () => void) => askFirst(current.current, proceed), [askFirst]);
  /** For an action that ends by opening another page: it asks once, before the action. */
  const askToLeave = useCallback((proceed: () => void) => askFirst(current.current, () => {
    released.current = true;
    current.current = null;
    proceed();
  }), [askFirst]);
  return { ask, askToLeave, question };
}
