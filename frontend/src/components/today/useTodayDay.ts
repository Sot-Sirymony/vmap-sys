import { useCallback, useEffect, useRef, useState } from 'react';
import { getDailyPlan, saveDailyFocus } from '../../api/dailyPlanApi';
import { getStep, updateStep, updateStepStatus } from '../../api/stepApi';
import { getTask, updateTask, updateTaskStatus } from '../../api/taskApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { DailyPlan, DailyPlanItem, WorkStatus } from '../../types/vision';
import { stepRequest, taskRequest } from '../../utils/entityRequests';
import { DAY_GROUPS, dayText, EMPTY_GROUPS, groupFor, groupsOf, itemKey, type DayGroupName, type DayGroups } from './todayModel';

/** FR-52-06: how long Undo is offered. */
export const UNDO_MS = 10_000;

type Group = DayGroupName;
type Groups = DayGroups;
type Place = { group: Group; index: number; item: DailyPlanItem };

/** FR-52-09: an action that failed, shown under its row. */
export type RowError = { message: string; retry: () => void };

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? tr(error.message) : tr(fallback));

function mapGroups(groups: Groups, change: (rows: DailyPlanItem[], group: Group) => DailyPlanItem[]): Groups {
  const next = { ...groups };
  for (const group of DAY_GROUPS) next[group] = change(groups[group], group);
  return next;
}

function withoutItem(groups: Groups, key: string): Groups {
  return mapGroups(groups, (rows) => rows.filter((row) => itemKey(row) !== key));
}

function findItem(groups: Groups, key: string): Place | null {
  for (const group of DAY_GROUPS) {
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
  const [groups, setGroups] = useState<Groups>(EMPTY_GROUPS);
  // V55 (FR-55-07): Focus items done today; the total is this plus the open Focus items.
  const [focusDone, setFocusDone] = useState(0);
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
      setFocusDone(next.groups?.focusDone ?? 0);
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
  const restore = (key: string, place: Place) => {
    setGroups((current) => {
      const cleaned = withoutItem(current, key);
      return { ...cleaned, [place.group]: insertAt(cleaned[place.group], place.index, place.item) };
    });
  };

  /** FR-55-07: a moved item leaves Focus; the rest keep their order. */
  const saveFocusWithout = useCallback((key: string) => {
    if (!token) return Promise.resolve();
    const rest = groupsRef.current.focus.filter((row) => itemKey(row) !== key);
    return saveDailyFocus(token, date, rest);
  }, [token, date]);

  const undoDone = useCallback(async (place: Place) => {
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
      if (place.group === 'focus') setFocusDone((count) => Math.max(0, count - 1));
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
    if (place.group === 'focus') setFocusDone((count) => count + 1);
    setStatus(token, item, 'COMPLETED')
      .then(() => {
        showToast(tr('Done: {title}', { title: item.title }), {
          duration: UNDO_MS,
          action: { label: tr('Undo'), onClick: () => void undoDone(place) },
        });
      })
      .catch((error: unknown) => {
        restore(key, place);
        if (place.group === 'focus') setFocusDone((count) => Math.max(0, count - 1));
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'Unable to save this.'), retry: () => complete(item) } }));
      })
      .finally(() => release(key));
  }, [token, showToast, undoDone]);

  /**
   * FR-52-07: Start sets In progress. FR-55-02 (AC-55-04): Start early on a
   * Coming up row moves it to In progress, with Undo.
   */
  const start = useCallback(function start(item: DailyPlanItem) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || !claim(key)) return;
    clearError(key);
    const early = place.group === 'comingUp';
    const started: DailyPlanItem = { ...item, status: 'IN_PROGRESS' };
    setGroups((current) => (early
      ? { ...withoutItem(current, key), inProgress: [started, ...withoutItem(current, key).inProgress] }
      : mapGroups(current, (rows) => rows.map((row) => (itemKey(row) === key ? started : row)))));
    setStatus(token, item, 'IN_PROGRESS')
      .then(() => {
        setMovedOrStarted((current) => [...current, tr('Started: {title}', { title: item.title })]);
        showToast(tr('Started: {title}', { title: item.title }), early ? {
          duration: UNDO_MS,
          action: {
            label: tr('Undo'),
            onClick: () => {
              setStatus(token, item, item.status)
                .then(() => restore(key, place))
                .catch((error: unknown) => showToast(errorText(error, 'Unable to undo this.'), { kind: 'error' }));
            },
          },
        } : undefined);
      })
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'Unable to save this.'), retry: () => start(item) } }));
      })
      .finally(() => release(key));
  }, [token, showToast]);

  /** FR-55-04: Unblock sets In progress, with Undo; the row moves to where it now fits. */
  const unblock = useCallback(function unblock(item: DailyPlanItem) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || !claim(key)) return;
    clearError(key);
    const freed: DailyPlanItem = { ...item, status: 'IN_PROGRESS' };
    setGroups((current) => {
      if (place.group === 'focus') return mapGroups(current, (rows) => rows.map((row) => (itemKey(row) === key ? freed : row)));
      const cleaned = withoutItem(current, key);
      const target = groupFor(freed, date);
      return { ...cleaned, [target]: [freed, ...cleaned[target]] };
    });
    setStatus(token, item, 'IN_PROGRESS')
      .then(() => {
        setMovedOrStarted((current) => [...current, tr('Unblocked: {title}', { title: item.title })]);
        showToast(tr('Unblocked: {title}', { title: item.title }), {
          duration: UNDO_MS,
          action: {
            label: tr('Undo'),
            onClick: () => {
              setStatus(token, item, 'BLOCKED')
                .then(() => restore(key, place))
                .catch((error: unknown) => showToast(errorText(error, 'Unable to undo this.'), { kind: 'error' }));
            },
          },
        });
      })
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'Unable to save this.'), retry: () => unblock(item) } }));
      })
      .finally(() => release(key));
  }, [token, date, showToast]);

  /** Saves the new date; resolves with how to put the old one back. */
  const saveMove = useCallback(async (item: DailyPlanItem, to: string, wasFocus: boolean, focusBefore: DayGroups['focus']): Promise<() => Promise<unknown>> => {
    if (!token) return () => Promise.resolve();
    // FR-55-07: a moved Focus item leaves Focus; Undo puts it back.
    const refocus = wasFocus ? await saveFocusWithout(itemKey(item)).then(() => () => saveDailyFocus(token, date, focusBefore)) : null;
    const withFocus = (revert: () => Promise<unknown>) => (refocus ? () => revert().then(refocus) : revert);
    if (item.kind === 'TASK') {
      const before = taskRequest(await getTask(token, item.id));
      const startDate = before.startDate && before.startDate > to ? to : before.startDate;
      await updateTask(token, item.id, { ...before, startDate, dueDate: to });
      return withFocus(() => updateTask(token, item.id, before));
    }
    const before = stepRequest(await getStep(token, item.id));
    await updateStep(token, item.id, { ...before, targetDate: to });
    return withFocus(() => updateStep(token, item.id, before));
  }, [token, date, saveFocusWithout]);

  const announceMove = useCallback((item: DailyPlanItem, to: string, place: NonNullable<ReturnType<typeof findItem>>, revert: () => Promise<unknown>) => {
    setMovedOrStarted((current) => [...current, tr('Moved: {title} to {date}', { title: item.title, date: dayText(to) })]);
    if (to <= date) void load();
    showToast(tr('Moved to {date}.', { date: dayText(to, 'short') }), {
      duration: UNDO_MS,
      action: {
        label: tr('Undo'),
        onClick: () => {
          revert()
            .then(() => {
              restore(itemKey(item), place);
              setMovedOrStarted((current) => current.slice(0, -1));
            })
            .catch((error: unknown) => showToast(errorText(error, 'Unable to undo this.'), { kind: 'error' }));
        },
      },
    });
  }, [date, showToast, load]);

  /** FR-52-07: Move to another day changes the due date (task) or target date (step); Undo puts it back. */
  const move = useCallback(function move(item: DailyPlanItem, to: string) {
    if (!token) return;
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!place || !claim(key)) return;
    clearError(key);
    const wasFocus = place.group === 'focus';
    const focusBefore = groupsRef.current.focus;
    if (to > date) {
      setGroups((current) => withoutItem(current, key));
    }
    saveMove(item, to, wasFocus, focusBefore)
      .then((revert) => announceMove(item, to, place, revert))
      .catch((error: unknown) => {
        restore(key, place);
        setRowErrors((current) => ({ ...current, [key]: { message: errorText(error, 'That date could not be saved.'), retry: () => move(item, to) } }));
      })
      .finally(() => release(key));
  }, [token, date, saveMove, announceMove]);

  /** V94: Move to… from its dialog. The row stays until the date is saved, and a refusal is thrown for the dialog. */
  const moveInDialog = useCallback(async (item: DailyPlanItem, to: string) => {
    const key = itemKey(item);
    const place = findItem(groupsRef.current, key);
    if (!token || !place || !claim(key)) {
      throw new Error('That date could not be saved.');
    }
    clearError(key);
    try {
      const revert = await saveMove(item, to, place.group === 'focus', groupsRef.current.focus);
      if (to > date) {
        setGroups((current) => withoutItem(current, key));
      }
      announceMove(item, to, place, revert);
    } finally {
      release(key);
    }
  }, [token, date, saveMove, announceMove]);

  /**
   * FR-52-08: after I'm blocked saved, the row shows Blocked at once.
   * FR-55-04: the day is then read again, so it moves to Stuck with its helpers.
   */
  const markedBlocked = useCallback((item: DailyPlanItem) => {
    const key = itemKey(item);
    clearError(key);
    setGroups((current) => mapGroups(current, (rows, group) => (group === 'doneToday' ? rows
      : rows.map((row) => (itemKey(row) === key ? { ...row, status: 'BLOCKED' } : row)))));
    void load();
  }, [load]);

  /** FR-55-06, FR-55-07: saves the day's Focus in the user's order, then reads the day again. */
  const saveFocus = useCallback(async (items: { kind: 'STEP' | 'TASK'; id: number }[]) => {
    if (!token) return;
    await saveDailyFocus(token, date, items);
    await load();
  }, [token, date, load]);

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
    plan, setPlan, startEarly, groups, focusDone, loadError, rowErrors, busy, movedOrStarted,
    load, complete, start, unblock, move, moveInDialog, markedBlocked, completeRecord, saveFocus,
  };
}
