import { useCallback, useMemo, useRef } from 'react';
import { newSaveNumber } from '../api/saveNumber';

export type SaveNumber = {
  /** The number of this form's save. `part` tells apart the records that one form makes. */
  of: (part?: string) => string;
  /** The form, or one part of it, was saved or opened anew: the next save is another one. */
  renew: (part?: string) => void;
};

/** V118 (FR-118-01): one number for a form from its opening until its save has worked or it is closed. */
export function useSaveNumber(): SaveNumber {
  const numbers = useRef(new Map<string, string>());
  const of = useCallback((part = '') => {
    const number = numbers.current.get(part) ?? newSaveNumber();
    numbers.current.set(part, number);
    return number;
  }, []);
  const renew = useCallback((part?: string) => {
    if (part === undefined) numbers.current.clear();
    else numbers.current.delete(part);
  }, []);
  return useMemo(() => ({ of, renew }), [of, renew]);
}
