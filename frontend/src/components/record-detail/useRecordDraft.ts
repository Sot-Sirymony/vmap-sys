import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { draftKey, readDraft, removeDraft, writeDraft } from '../../utils/sessionDrafts';

/** Empty, null and not there are the same value of a field. */
const same = (a: unknown, b: unknown) => String(a ?? '') === String(b ?? '');

function onlyChanged<T extends object>(changes: Partial<T>, saved: T | null): Partial<T> {
  if (!saved) return changes;
  return Object.fromEntries(Object.entries(changes).filter(([name, value]) => !same(value, saved[name as keyof T]))) as Partial<T>;
}

/**
 * V135 (FR-135-10 to FR-135-14): what was changed in a record's window and is not saved yet. It stays in this tab
 * (D-98-5), so that going to another record, Back or a reload loses nothing; it is there again when the record opens.
 */
export function useRecordDraft<T extends object>(record: string, saved: T | null, off: boolean) {
  const userId = useContext(AuthContext)?.user?.id;
  const key = draftKey(userId, `record:${record}:changes`);
  const [kept, setKept] = useState<Partial<T>>(() => readDraft<Partial<T>>(key) ?? {});
  // Two changes of one press build on each other.
  const latest = useRef(kept);

  const put = useCallback((next: Partial<T>) => {
    latest.current = next;
    // A cleared value has to stay in the text that is kept: JSON leaves undefined out.
    if (Object.keys(next).length > 0) {
      writeDraft(key, Object.fromEntries(Object.entries(next).map(([name, value]) => [name, value ?? null])));
    } else removeDraft(key);
    setKept(next);
  }, [key]);

  const changes = useMemo(() => (off ? {} as Partial<T> : onlyChanged(kept, saved)), [kept, saved, off]);
  return {
    changes,
    dirty: Object.keys(changes).length > 0,
    change: (next: Partial<T>) => put(onlyChanged({ ...latest.current, ...next }, saved)),
    discard: () => put({}),
    /** These values are on the server now. What was typed over them in the meantime is still a change. */
    sent: (values: Partial<T>) => put(Object.fromEntries(Object.entries(latest.current).filter(([name, value]) =>
      !(name in values) || !same(typeof value === 'string' ? value.trim() : value, values[name as keyof T]))) as Partial<T>),
  };
}
