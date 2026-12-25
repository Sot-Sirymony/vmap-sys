import { useCallback, useEffect, useState } from 'react';
import { searchRecords, type SearchResult } from '../api/searchApi';
import { useDebouncedValue } from './useDebouncedValue';

/** FR-98-23: one letter finds too much to be of use. */
export const SHORTEST_SEARCH = 2;

type Answer = { text: string; results: SearchResult[]; failed: boolean };

const NOTHING: Answer = { text: '', results: [], failed: false };

/**
 * V98 (FR-98-23, FR-98-24): the records for what was typed. An answer counts
 * only for the text it was asked for, so a slow answer never replaces a newer one.
 */
export function useRecordSearch(token: string | null, typed: string) {
  const wanted = typed.trim().length >= SHORTEST_SEARCH ? typed.trim() : '';
  const asked = useDebouncedValue(wanted, 200);
  const [answer, setAnswer] = useState<Answer>(NOTHING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token || !asked) {
      return undefined;
    }
    let current = true;
    searchRecords(token, asked)
      .then((results) => ({ text: asked, results, failed: false }))
      .catch(() => ({ text: asked, results: [], failed: true }))
      .then((next) => {
        if (current) setAnswer(next);
      });
    return () => {
      current = false;
    };
  }, [token, asked, attempt]);

  const retry = useCallback(() => {
    setAnswer(NOTHING);
    setAttempt((count) => count + 1);
  }, []);

  const answered = wanted !== '' && answer.text === wanted;
  return {
    results: answered ? answer.results : [],
    searching: wanted !== '' && !answered,
    failed: answered && answer.failed,
    retry,
  };
}
