import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getGrowthSettings, saveGrowthSettings } from '../api/growthApi';

/**
 * V67 (GW-FR-15, D-67-8): Hide the wisdom tools. One small store shared by the
 * sidebar, Today, the Dashboard and the weekly summary, so turning it on or
 * off changes every one of them at once. Off until the server says otherwise.
 */
let hidden = false;
let loadedFor: string | null = null;
const listeners = new Set<() => void>();

function publish(next: boolean) {
  hidden = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** For tests: forget what was loaded. */
export function resetHideWisdom() {
  hidden = false;
  loadedFor = null;
}

export function useHideWisdom(token: string | null | undefined) {
  const value = useSyncExternalStore(subscribe, () => hidden, () => hidden);

  useEffect(() => {
    if (!token || loadedFor === token) return;
    loadedFor = token;
    Promise.resolve()
      .then(() => getGrowthSettings(token))
      .then((settings) => publish(Boolean(settings?.hideWisdom)))
      .catch(() => undefined);
  }, [token]);

  const setHidden = useCallback(async (next: boolean) => {
    if (!token) return;
    const saved = await saveGrowthSettings(token, { hideWisdom: next });
    publish(Boolean(saved.hideWisdom));
  }, [token]);

  return { hidden: value, setHidden };
}
