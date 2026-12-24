import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { askReleaseIfDue, reloadForNewBuild, waitingBuild } from '../../utils/release';
import { hasUnsavedWork } from '../../utils/unsavedWork';
import { updateNow } from '../../utils/updateNow';

/**
 * V100 (FR-100-08 to FR-100-10, D-100-3): once a newer build is out, the next
 * change of page loads it. With a form open or text not saved nothing reloads;
 * a message offers it instead. Shows nothing itself.
 */
export function ReleaseWatcher() {
  const { pathname } = useLocation();
  const { showToast } = useOptionalToast();
  const page = useRef(pathname);
  const offeredFor = useRef<string | null>(null);

  const offer = useCallback(() => {
    const build = waitingBuild();
    if (build && offeredFor.current !== build) {
      offeredFor.current = build;
      showToast(tr('A new version is ready'), { kind: 'info', action: { label: tr('Update'), onClick: updateNow } });
    }
  }, [showToast]);

  const offerIfUnsaved = useCallback(() => {
    if (waitingBuild() && hasUnsavedWork()) offer();
  }, [offer]);

  // Before the new page is painted, and after the old one, with its fields, has left the screen.
  useLayoutEffect(() => {
    if (page.current === pathname) return;
    page.current = pathname;
    if (!waitingBuild()) {
      void askReleaseIfDue().then(offerIfUnsaved);
    } else if (!reloadForNewBuild(pathname)) {
      offer();
    }
  }, [pathname, offer, offerIfUnsaved]);

  useEffect(() => {
    const usedAgain = () => {
      if (document.visibilityState === 'visible') void askReleaseIfDue().then(offerIfUnsaved);
    };
    document.addEventListener('visibilitychange', usedAgain);
    window.addEventListener('focus', usedAgain);
    document.addEventListener('input', offerIfUnsaved);
    return () => {
      document.removeEventListener('visibilitychange', usedAgain);
      window.removeEventListener('focus', usedAgain);
      document.removeEventListener('input', offerIfUnsaved);
    };
  }, [offerIfUnsaved]);

  return null;
}
