import { useCallback, useEffect, useState } from 'react';
import { listFollowUps } from '../api/followUpApi';
import type { FollowUp } from '../types/vision';

/** "TASK:12" or "STEP:7". */
export function followUpKey(kind: 'TASK' | 'STEP', id: number): string {
  return `${kind}:${id}`;
}

/**
 * V42 (D-42-7): every follow-up of the signed-in user, in one call, keyed by
 * the task or step that acts on it (the newest action wins). Lists use it to
 * show "Created from" without a query per row. Fails soft: no map, no icons.
 */
export function useFollowUps(token: string | null | undefined) {
  const [byRecord, setByRecord] = useState<Map<string, FollowUp>>(new Map());
  const [all, setAll] = useState<FollowUp[]>([]);

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      const rows = await listFollowUps(token);
      const map = new Map<string, FollowUp>();
      for (const row of rows) {
        const key = followUpKey(row.kind, row.recordId);
        if (!map.has(key)) map.set(key, row);
      }
      setAll(rows);
      setByRecord(map);
    } catch {
      setAll([]);
      setByRecord(new Map());
    }
  }, [token]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { byRecord, all, reload };
}
