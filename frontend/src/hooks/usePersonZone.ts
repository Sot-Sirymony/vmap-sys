import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { saveAccountTimeZone } from '../api/accountApi';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { browserZone, personZone, setPersonZone, subscribePersonZone } from '../utils/localDate';

/** V111 (FR-111-01): the saved zone, or null while none is saved. The page follows a change at once. */
export function usePersonZone(): string | null {
  return useSyncExternalStore(subscribePersonZone, personZone, personZone);
}

/** V111 (FR-111-04): saves another zone and offers Undo. It throws when the zone could not be saved. */
export function useChangeZone(token: string | null | undefined) {
  const { showToast } = useToast();
  return useCallback(async (next: string) => {
    if (!token) return;
    const before = personZone() ?? browserZone();
    const save = async (zone: string) => {
      await saveAccountTimeZone(token, zone);
      setPersonZone(zone);
    };
    await save(next);
    showToast(tr('Your days and reminders now follow this time.'), {
      key: 'time-zone',
      ...(before && before !== next ? {
        action: { label: tr('Undo'), onClick: () => save(before).catch(() => showToast(tr('Unable to undo this.'), { kind: 'error' })) },
      } : {}),
    });
  }, [token, showToast]);
}

/**
 * V111 (FR-111-02): without a saved zone the browser's is saved, once. True
 * while that runs, so no page asks for a day the server cannot know yet. When
 * it cannot be saved the pages open all the same and follow the browser's day.
 */
export function useFirstZone(token: string | null, restoring: boolean): boolean {
  const zone = usePersonZone();
  const [triedFor, setTriedFor] = useState<string | null>(null);
  const needed = Boolean(token) && !restoring && zone === null && triedFor !== token && browserZone() !== '';
  useEffect(() => {
    if (!needed || !token) return;
    saveAccountTimeZone(token, browserZone(), true)
      .then((saved) => setPersonZone(saved.timeZone))
      .catch(() => undefined)
      .finally(() => setTriedFor(token));
  }, [needed, token]);
  return needed;
}
