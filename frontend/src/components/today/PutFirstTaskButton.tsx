import { useEffect, useState } from 'react';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { tr } from '../../i18n/translate';
import type { TaskItem } from '../../types/vision';
import { Button } from '../common/Button';
import { findFirstOpenTask, putTaskOnToday, todayLink } from './firstTask';

/**
 * V71 (FR-71-06 to FR-71-08): "Put my first task on Today" after a plan is
 * added or the core plan is ready. It adds the plan's first open task to
 * today's Focus and opens Today with it highlighted. Without an open task it
 * renders `fallback` (Go to Today on the Plan checklist) or nothing.
 */
export function PutFirstTaskButton({ token, dreamId, variant = 'primary', fallback = null, refreshKey }: Readonly<{
  token: string;
  dreamId: number;
  variant?: 'primary' | 'secondary' | 'text';
  fallback?: React.ReactNode;
  /** Changes when the plan changes (for example after Undo), so the task is looked up again. */
  refreshKey?: unknown;
}>) {
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskItem | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    findFirstOpenTask(token, dreamId).then((found) => live && setTask(found)).catch(() => live && setTask(null));
    return () => {
      live = false;
    };
  }, [token, dreamId, refreshKey]);

  if (task === undefined) return null;
  if (task === null) return <>{fallback}</>;

  const put = async () => {
    setBusy(true);
    setError('');
    try {
      navigate(todayLink(task.id, await putTaskOnToday(token, task)));
    } catch (failure) {
      setError(failure instanceof Error ? tr(failure.message) : tr('Unable to save this.'));
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant={variant} disabled={busy} onClick={() => void put()}
        title={tr('Adds "{title}" to your focus for today', { title: task.title })}>
        {tr('Put my first task on Today')}
      </Button>
      {error && <Typography variant="caption" color="error.main" role="alert">{error}</Typography>}
    </>
  );
}
