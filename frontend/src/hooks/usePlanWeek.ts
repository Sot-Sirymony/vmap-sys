import { useCallback, useState } from 'react';
import { planTasksWeek } from '../api/taskApi';
import { UNDO_MS } from '../components/today/useTodayDay';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';

/** A task or step with the week it is planned for now ('' for none), which is what Undo gives back. */
export type WeekItem = { kind: 'STEP' | 'TASK'; id: number; title: string; from: string };

/** One request for each week the items had, so Undo gives every item its own week back. */
function byWeek(items: WeekItem[]): [string, WeekItem[]][] {
  const weeks = new Map<string, WeekItem[]>();
  for (const item of items) weeks.set(item.from, [...(weeks.get(item.from) ?? []), item]);
  return [...weeks];
}

/**
 * V111 (FR-111-18, FR-111-19, FR-111-22): plans tasks and steps for a week, or takes them out with a blank week, and
 * offers Undo. Only the planned week changes, never a date (BR-111-3).
 */
export function usePlanWeek(token: string, onSaved: () => void) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const planWeek = useCallback(async (items: WeekItem[], week: string, message: string): Promise<boolean> => {
    const send = (rows: WeekItem[], value: string) => planTasksWeek(token,
      rows.filter((row) => row.kind === 'TASK').map((row) => row.id), value,
      rows.filter((row) => row.kind === 'STEP').map((row) => row.id));
    setSaving(true);
    setError('');
    try {
      await send(items, week);
      showToast(message, {
        duration: UNDO_MS,
        action: {
          label: tr('Undo'),
          onClick: () => {
            Promise.all(byWeek(items).map(([from, rows]) => send(rows, from)))
              .catch((undoError: unknown) => showToast(undoError instanceof Error ? tr(undoError.message) : tr('Unable to undo this.'), { kind: 'error' }))
              .finally(onSaved);
          },
        },
      });
      onSaved();
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
      return false;
    } finally {
      setSaving(false);
    }
  }, [token, onSaved, showToast]);

  return { planWeek, saving, error };
}
