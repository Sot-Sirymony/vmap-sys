import { useEffect, useRef, useState } from 'react';

/**
 * V53 (FR-53-17, AC-53-15): leaving with a pending or failed save asks first.
 * Closing or reloading the tab uses the browser's own question. The browser's
 * Back button is caught with one extra history entry for this page: while
 * the work is not safe, Back stays here and asks; once it is safe, Back goes
 * on as the user meant. Returns whether to ask, and the answers.
 */
export function useLeaveGuard(unsafe: boolean) {
  const [asking, setAsking] = useState(false);
  const guarded = useRef(false);
  const unsafeRef = useRef(unsafe);
  unsafeRef.current = unsafe;

  useEffect(() => {
    if (!unsafe) {
      return undefined;
    }
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need a value to show their question.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    if (!guarded.current) {
      window.history.pushState({ ...(window.history.state ?? {}), planBuilderGuard: true }, '', window.location.href);
      guarded.current = true;
    }
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [unsafe]);

  useEffect(() => {
    const onPop = () => {
      if (!guarded.current) {
        return;
      }
      guarded.current = false;
      if (unsafeRef.current) {
        setAsking(true);
      } else {
        window.history.back();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return {
    asking,
    stay: () => {
      setAsking(false);
      window.history.pushState({ ...(window.history.state ?? {}), planBuilderGuard: true }, '', window.location.href);
      guarded.current = true;
    },
    leave: () => {
      setAsking(false);
      window.history.back();
    },
  };
}
