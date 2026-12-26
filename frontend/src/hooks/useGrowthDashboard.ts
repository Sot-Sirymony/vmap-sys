import { useCallback, useEffect, useState } from 'react';
import { getGrowthDashboard } from '../api/growthApi';
import type { GrowthDashboard } from '../types/growth';

/** V102: the growth figures, one request for the first screen and the topics. Undefined while loading, null when it failed. */
export function useGrowthDashboard(token: string | null) {
  const [growth, setGrowth] = useState<GrowthDashboard | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    setGrowth(undefined);
    getGrowthDashboard(token).then((next) => live && setGrowth(next)).catch(() => live && setGrowth(null));
    return () => {
      live = false;
    };
  }, [token, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { growth, retry };
}
