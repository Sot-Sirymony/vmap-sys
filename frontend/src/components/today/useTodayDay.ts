import { useCallback, useEffect, useRef, useState } from 'react';
import { getDailyPlan } from '../../api/dailyPlanApi';
import { getStep, updateStep, updateStepStatus } from '../../api/stepApi';
import { getTask, updateTask, updateTaskStatus } from '../../api/taskApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { DailyPlan, DailyPlanItem, WorkStatus } from '../../types/vision';
import { stepRequest, taskRequest } from '../../utils/entityRequests';
import { dayText, groupsOf, itemKey } from './todayModel';

/** FR-52-06: how long Undo is offered. */
export const UNDO_MS = 10_000;

type Group = 'late' | 'dueToday' | 'doneToday';
type Groups = Record<Group, DailyPlanItem[]>;

/** FR-52-09: an action that failed, shown under its row. */
export type RowError = { message: string; retry: () => void };

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? tr(error.message) : tr(fallback));

function withoutItem(groups: Groups, key: string): Groups {
  return {
    late: groups.late.filter((row) => itemKey(row) !== key),
    dueToday: groups.dueToday.filter((row) => itemKey(row) !== key),
    doneToday: groups.doneToday.filter((row) => itemKey(row) !== key),
  };
}

function findItem(groups: Groups, key: string): { group: Group; index: number; item: DailyPlanItem } | null {
  for (const group of ['late', 'dueToday', 'doneToday'] as Group[]) {
    const index = groups[group].findIndex((row) => itemKey(row) === key);
    if (index >= 0) return { group, index, item: groups[group][index] };
  }
  return null;
}

function insertAt(list: DailyPlanItem[], index: number, item: DailyPlanItem): DailyPlanItem[] {
  const next = [...list];
  next.splice(Math.min(index, next.length), 0, item);
  return next;
}

const setStatus = (token: string, item: DailyPlanItem, status: WorkStatus) => (item.kind === 'STEP'
  ? updateStepStatus(token, item.id, status)
  : updateTaskStatus(token, item.id, status));

/**
 * V52 (FR-52-06 to FR-52-10): the day on Today and what the rows do to it.
 * Each action shows at once (optimistic), sends one request per row, updates
 * only that row and the summary, and on failure puts the row back with the
 * server's reason under it and Try again. Done and Move offer Undo for ten
 * seconds through the normal endpoints (no hidden history).
 */
export function useTodayDay(token: string | null | undefined, date: string) {
  const { showToast } = useToast();
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [groups, setGroups] = useState<Groups>({ late: [], dueToday: [], doneToday: [] });
  const [loadError, setLoadError] = useState('');
  const [rowErrors, setRowErrors] = useState<Record<string, RowError>>({});
  const [busy, setBusy] = useState<Set<string>>(new Set());
  // What happened today, for Close the day (FR-52-18).
  const [movedOrStarted, setMovedOrStarted] = useState<string[]>([]);
  const busyRef = useRef(new Set<string>());
  const groupsRef = useRef(groups);
  groupsRef.current = groups;

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      const next = await getDailyPlan(token, date);
      setPlan(next);
      setGroups(groupsOf(next));
    } catch (error) {
      setLoadError(errorText(error, 'Unable to load today.'));
    }
  }, [token, date]);

  useEffect(() => {
    setPlan(null);
    setRowErrors({});
    setMovedOrStarted([]);
    void load();
  }, [load]);

  /** FR-52-06 (AC-52-07): one request per row while it saves. */
  const claim = (key: string) => {
    if (busyRef.current.has(key)) return false;
    busyRef.current.add(key);
    setBusy(new Set(busyRef.current));
    return true;
  };
  const release = (key: string) => {
    busyRef.current.delete(key);
    setBusy(new Set(busyRef.current));
  };
  const clearError = (key: string) => setRowErrors((current) => {
    if (!current[key]) return current;
    const next = { ...current };
    delete next[key];
    return next;
  });

  /** Puts a row back where it was before an action. */
  const restore = (key: string, place: { group: Group; index: number; item: DailyPlanItem }) => {
    setGroups((current) => {
      const cleaned = withoutItem(current, key);
      return { ...cleaned, [place.group]: insertAt(cleaned[place.group], place.index, place.item) };
    });
  };

  const undoDone = useCallback(async (place: { group: Group; index: number; item: DailyPlanItem }) => {
    if (!token) return;
    const { item } = place;
    const key = itemKey(item);
    try {
      if (item.kind === 'TASK') {
        const saved = await getTask(token, item.id);
        await updateTask(token, item.id, {
          ...taskRequest(saved),
          status: item.status,
          progressPercent: item.progressPercent ?? saved.progressPercent,
        });
      } else {
        await setStatus(token, item, item.status);
      }
      restore(key, place);
      showToast(tr('Undone: {title}', { title: item.title }), { kind: 'info' });
    } catch (error) {
      showToast(errorText(error, 'Unable to undo this.'), { kind: 'error' });
    }
  }, [token, showToast]);

  const complete = useCallback(function complete(item: DailyPlanItem) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || place.group === 'doneToday' || !claim(key)) return;
    clearError(key);
    setGroups((current) => {
      const cleaned = withoutItem(current, key);
      return { ...cleaned, doneToday: [...cleaned.doneToday, { ...item, status: 'COMPLETED' }] };
    });
    setStatus(token, item, 'COMPLETED')
      .then(() => {
        showToast(tr('Done: {title}', { title: item.title }), {
          duration: UNDO_MS,
          action: { label: tr('Undo'), onClick: () => void undoDone(place) },
        });
      })
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'Unable to save this.'), retry: () => complete(item) } }));
      })
      .finally(() => release(key));
  }, [token, showToast, undoDone]);

  /** FR-52-07: Start sets In progress. */
  const start = useCallback(function start(item: DailyPlanItem) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || !claim(key)) return;
    clearError(key);
    setGroups((current) => ({ ...current, [place.group]: current[place.group].map((row) => (itemKey(row) === key ? { ...row, status: 'IN_PROGRESS' } : row)) }));
    setStatus(token, item, 'IN_PROGRESS')
      .then(() => {
        setMovedOrStarted((current) => [...current, tr('Started: {title}', { title: item.title })]);
        showToast(tr('Started: {title}', { title: item.title }));
      })
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'Unable to save this.'), retry: () => start(item) } }));
      })
      .finally(() => release(key));
  }, [token, showToast]);

  /** FR-52-07: Move to another day changes the due date (task) or target date (step); Undo puts it back. */
  const move = useCallback(function move(item: DailyPlanItem, to: string) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || !claim(key)) return;
    clearError(key);
    if (to > date) {
      setGroups((current) => withoutItem(current, key));
    }
    const save = async (): Promise<() => Promise<unknown>> => {
      if (item.kind === 'TASK') {
        const before = taskRequest(await getTask(token, item.id));
        const startDate = before.startDate && before.startDate > to ? to : before.startDate;
        await updateTask(token, item.id, { ...before, startDate, dueDate: to });
        return () => updateTask(token, item.id, before);
      }
      const before = stepRequest(await getStep(token, item.id));
      await updateStep(token, item.id, { ...before, targetDate: to });
      return () => updateStep(token, item.id, before);
    };
    save()
      .then((revert) => {
        setMovedOrStarted((current) => [...current, tr('Moved: {title} to {date}', { title: item.title, date: dayText(to) })]);
        if (to <= date) void load();
        showToast(tr('Moved to {date}.', { date: dayText(to, 'short') }), {
          duration: UNDO_MS,
          action: {
            label: tr('Undo'),
            onClick: () => {
              revert()
                .then(() => {
                  restore(key, place);
                  setMovedOrStarted((current) => current.slice(0, -1));
                })
                .catch((error: unknown) => showToast(errorText(error, 'Unable to undo this.'), { kind: 'error' }));
            },
          },
        });
      })
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'That date could not be saved.'), retry: () => move(item, to) } }));
      })
      .finally(() => release(key));
  }, [token, date, showToast, load]);

  /** FR-52-08: after I'm blocked saved, the row shows Blocked. */
  const markedBlocked = useCallback((item: DailyPlanItem) => {
    const key = itemKey(item);
    clearError(key);
    setGroups((current) => ({
      late: current.late.map((row) => (itemKey(row) === key ? { ...row, status: 'BLOCKED' } : row)),
      dueToday: current.dueToday.map((row) => (itemKey(row) === key ? { ...row, status: 'BLOCKED' } : row)),
      doneToday: current.doneToday,
    }));
  }, []);

  /** FR-52-13: Done from Also today; the row on Today moves too when it is there. */
  const completeRecord = useCallback(async (kind: 'STEP' | 'TASK', id: number, title: string) => {
    if (!token) return;
    const onToday = findItem(groupsRef.current, `${kind}-${id}`);
    if (onToday && onToday.group !== 'doneToday') {
      complete(onToday.item);
      return;
    }
    const stand: DailyPlanItem = { kind, id, title, code: '', owner: '', priority: 'MEDIUM', dueDate: date, status: 'NOT_STARTED', overdue: false, dreamId: 0, dreamTitle: '' };
    await setStatus(token, stand, 'COMPLETED');
    showToast(tr('Done: {title}', { title }));
    void load();
  }, [token, date, complete, showToast, load]);

  /** FR-52-16: Start it early, for the next due item on an empty day. */
  const startEarly = useCallback((item: DailyPlanItem) => {
    if (!token) return;
    setStatus(token, item, 'IN_PROGRESS')
      .then(() => {
        showToast(tr('Started: {title}', { title: item.title }));
        setPlan((current) => (current?.nextDue ? { ...current, nextDue: { ...current.nextDue, status: 'IN_PROGRESS' } } : current));
      })
      .catch((error: unknown) => showToast(errorText(error, 'Unable to save this.'), { kind: 'error' }));
  }, [token, showToast]);

  return {
    plan, setPlan, startEarly, groups, loadError, rowErrors, busy, movedOrStarted,
    load, complete, start, move, markedBlocked, completeRecord,
  };
}
