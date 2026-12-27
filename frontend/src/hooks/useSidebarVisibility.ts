import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { saveSidebarVisibility } from '../api/navApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { chooseSidebarHidden, isSidebarHidden, subscribeSidebarHidden } from './sidebarVisibilityStore';

// Saves go one after another, so the last press is the one that stays (FR-126-16).
let queue: Promise<unknown> = Promise.resolve();
let latest = 0;
/** A press made while the stored session was still being renewed: saved once there is a token. */
let unsent: { userId: number; hidden: boolean } | null = null;

/** V126 (FR-126-05, FR-126-10): the view changes at once; the account is saved behind it. */
export function useSidebarVisibility() {
  const { user, token } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id;
  const hidden = useSyncExternalStore(subscribeSidebarHidden, () => isSidebarHidden(userId));

  const save = useCallback((withToken: string, next: boolean) => {
    const mine = ++latest;
    queue = queue
      .then(() => saveSidebarVisibility(withToken, next))
      .catch(() => {
        // FR-126-15: the view stays; only the newest press is worth a message.
        if (mine === latest) {
          showToast(tr("Couldn't save your sidebar choice. It may come back next time."), { kind: 'error' });
        }
      });
  }, [showToast]);

  const setHidden = useCallback((next: boolean) => {
    if (userId === undefined) return;
    chooseSidebarHidden(userId, next);
    if (token) {
      unsent = null;
      save(token, next);
    } else {
      unsent = { userId, hidden: next };
    }
  }, [userId, token, save]);

  useEffect(() => {
    if (!token || !unsent) return;
    const waiting = unsent;
    unsent = null;
    if (waiting.userId === userId) save(token, waiting.hidden);
  }, [token, userId, save]);

  return { hidden, setHidden };
}
