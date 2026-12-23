import { useEffect, useRef, useState } from 'react';
import { getPlanLoad } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { PlanLoad } from '../../types/vision';

const DELAY_MS = 1000;

/**
 * V76 (FR-76-35, FR-76-36): the weekly load, worked out by the server from the
 * stored draft and asked for again a moment after a change. version says what
 * the load depends on. The last answer stays while the next one is on its way.
 */
export function usePlanLoad({ token, dreamId, version, saveDraft }: {
  token: string;
  dreamId: number;
  version: string;
  saveDraft: () => Promise<void>;
}): { load: PlanLoad | null; error: string } {
  const [load, setLoad] = useState<PlanLoad | null>(null);
  const [error, setError] = useState('');
  const saveRef = useRef(saveDraft);
  useEffect(() => {
    saveRef.current = saveDraft;
  });

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      saveRef.current().then(() => getPlanLoad(token, dreamId)).then((answer) => {
        if (!cancelled) {
          setLoad(answer);
          setError('');
        }
      }).catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to work out your weeks.'));
        }
      });
    }, DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [token, dreamId, version]);

  return { load, error };
}
