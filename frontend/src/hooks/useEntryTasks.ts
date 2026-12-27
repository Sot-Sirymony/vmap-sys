import { useCallback, useEffect, useState } from 'react';
import { listEntryTasks } from '../api/growthApi';
import { useRecordsChanged } from '../components/in-place/recordsChanged';
import { useAuth } from '../context/AuthContext';
import type { EntryTask, EntryTaskKind } from '../types/growth';

/**
 * V107 (FR-107-14): the tasks that entries of one kind led to, by entry. Null until they are known, so that a button
 * to add a task never stands on an entry that already has one.
 */
export function useEntryTasks(kind: EntryTaskKind) {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Map<number, EntryTask> | null>(null);

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      const found = await listEntryTasks(token, kind);
      setTasks(new Map((found ?? []).map((task) => [task.entryId, task])));
    } catch {
      // The entries still work without their tasks; what was known stays.
    }
  }, [token, kind]);

  useEffect(() => {
    void reload();
  }, [reload]);
  // A task changed in the drawer or a window over this page.
  useRecordsChanged(() => void reload());

  return { tasks, reload };
}

export type EntryTasks = ReturnType<typeof useEntryTasks>;
