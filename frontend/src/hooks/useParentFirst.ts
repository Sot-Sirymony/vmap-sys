import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { firstMissing, formPath, pathToMissing, thenFrom, type ChainKind } from '../utils/planChain';

/** Whether the lists of what a record can belong to have been read; when that failed, the form simply opens. */
export type ParentsState = 'loading' | 'known' | 'failed';

/**
 * V99 (FR-99-20 to FR-99-22, BR-99-2): a create button is never off because
 * something is missing. `missing` is what has to be made first, and
 * `goToMissing` leads there. The page that makes it calls `comeBack` after
 * saving, which opens the form the person wanted.
 */
export function useParentFirst(wanted: ChainKind, counts: Partial<Record<ChainKind, number>>) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [then, setThen] = useState<ChainKind[]>([]);

  // Read before the page takes its create parameters out of the address.
  useEffect(() => {
    if (searchParams.get('create') === wanted) {
      setThen(thenFrom(searchParams));
    }
  }, [searchParams, wanted]);

  const missing = firstMissing(counts);
  return {
    missing,
    goToMissing: () => missing && navigate(pathToMissing(missing, wanted, then)),
    /** After a save that closed the form; true when it left this page. */
    comeBack: (keptOpen: boolean) => {
      if (keptOpen || then.length === 0) return;
      setThen([]);
      navigate(formPath(then[0], then.slice(1)));
    },
    /** The person cancelled, so nothing opens after a later save. */
    forget: () => setThen([]),
  };
}
