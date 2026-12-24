import { useCallback, useRef, useState } from 'react';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import type { VisionArea } from '../types/vision';
import { areaSummary, NO_AREA_NUMBERS, type AreaNumbers } from '../utils/areaSummary';

/** An area's numbers, "loading" while they are on their way, or null when they are not known (BR-95-2). */
export type AreaNumbersState = AreaNumbers | 'loading' | null;

type Loaded = { status: 'loading' | 'ready' | 'failed'; byArea: Map<number, AreaNumbers> };

/**
 * V95 (FR-95-14 to FR-95-16): the dream and goal numbers of the Vision Areas page. They load beside
 * the areas, never before them (NFR-95-01), and again each time the page loads its areas.
 *
 * While they load again, areas whose numbers were known keep them, so the table does not
 * flicker; an area that is new or just restored shows as loading, never as 0.
 */
export function useAreaNumbers(token: string | null) {
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading', byArea: new Map() });
  const latest = useRef(0);
  const lastAreas = useRef<Promise<VisionArea[]>>(Promise.resolve([]));

  const load = useCallback(async (areas: Promise<VisionArea[]>) => {
    if (!token) return;
    lastAreas.current = areas;
    latest.current += 1;
    const request = latest.current;
    setLoaded((current) => ({ status: 'loading', byArea: current.byArea }));
    let next: Loaded;
    try {
      // The page itself reports areas that cannot load; the numbers only need their ids.
      const [dreams, goals, live] = await Promise.all([listDreams(token), listGoals(token), areas.catch(() => [])]);
      const byArea = areaSummary(dreams, goals);
      for (const area of live) {
        if (!area.archived && !byArea.has(area.id)) byArea.set(area.id, NO_AREA_NUMBERS);
      }
      next = { status: 'ready', byArea };
    } catch {
      next = { status: 'failed', byArea: new Map() };
    }
    // An answer to an older request must not replace a newer one.
    if (request === latest.current) setLoaded(next);
  }, [token]);

  const retry = useCallback(() => load(lastAreas.current), [load]);

  function numbersOf(area: VisionArea): AreaNumbersState {
    // Archived dreams go with their area, so there is nothing to count (FR-95-16).
    if (area.archived) return null;
    return loaded.byArea.get(area.id) ?? (loaded.status === 'loading' ? 'loading' : null);
  }

  return { numbersOf, load, retry, loading: loaded.status === 'loading', failed: loaded.status === 'failed' };
}

/** The numbers when they are known, for filters, counts and sorting. */
export function knownNumbers(state: AreaNumbersState): AreaNumbers | undefined {
  return state === null || state === 'loading' ? undefined : state;
}
