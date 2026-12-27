import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { getEntryPrivacy, setEntryTask } from '../../api/growthApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { failed } from '../../hooks/useArchiveUndo';
import type { EntryTasks } from '../../hooks/useEntryTasks';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { EntryTaskKind } from '../../types/growth';
import { workStatusLabels } from '../../utils/enumLabels';
import { formatDay } from '../../utils/formatDay';
import { localDateIso } from '../../utils/localDate';
import { addDaysIso } from '../today/todayModel';
import { Button } from '../common/Button';
import { useInPlace } from '../in-place/InPlaceContext';

/** A task's title has at most this many characters; longer words go on in its description. */
const TITLE_MAX = 220;
const DAYS_AHEAD = 7;

/** The words of an entry as the start of a task. */
export function taskFrom(text: string, today: string) {
  const clean = text.trim().replace(/\s+/g, ' ');
  const params = new URLSearchParams({ create: 'task', dueDate: addDaysIso(today, DAYS_AHEAD) });
  if (clean.length <= TITLE_MAX) {
    params.set('title', clean);
  } else {
    const cut = clean.slice(0, TITLE_MAX - 1);
    params.set('title', `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1))}…`);
    params.set('description', text.trim());
  }
  return `?${params.toString()}`;
}

/**
 * V107 (FR-107-11 to FR-107-15, BR-107-1): from a private entry to a task. The task form opens over the page with the
 * words filled in, and nothing is saved until the person saves there. Afterwards the entry shows what came of it.
 */
export function AddToPlan({ kind, entryId, text, goalId, entryTasks, onBack }: Readonly<{
  kind: EntryTaskKind;
  entryId: number;
  text?: string | null;
  goalId?: number | null;
  entryTasks: EntryTasks;
  /** Puts the person back at the entry. */
  onBack: () => void;
}>) {
  const { t } = useI18n();
  const { token } = useAuth();
  const { showToast } = useToast();
  const inPlace = useInPlace();
  const [opening, setOpening] = useState(false);
  const task = entryTasks.tasks?.get(entryId);

  if (!token || !entryTasks.tasks || !inPlace?.openForm || (!task && !text?.trim())) return null;
  const showTask = (id: number) => inPlace.show('task', id);

  async function remember(taskId: number) {
    try {
      await setEntryTask(token!, kind, entryId, taskId);
      await entryTasks.reload();
      showToast(tr('Added to your plan.'), {
        untilPageChange: true, key: 'entry-task',
        action: { label: tr('Open the task'), onClick: () => showTask(taskId) },
        secondAction: { label: tr('Back to the entry'), onClick: onBack },
      });
    } catch (error) {
      showToast(failed(tr('The task is saved, but this entry could not remember it.'), error), {
        kind: 'error', untilPageChange: true, key: 'entry-task', action: { label: tr('Try again'), onClick: () => void remember(taskId) },
      });
    }
  }

  async function add() {
    setOpening(true);
    // Without an answer, the sentence that warns about a coach is the safe one.
    const hasCoach = await getEntryPrivacy(token!).then((privacy) => Boolean(privacy?.coachName), () => true);
    setOpening(false);
    inPlace?.openForm?.({
      type: 'form', form: 'task', search: taskFrom(text ?? '', localDateIso()),
      fromEntry: { key: `${kind}-${entryId}`, goalId, hasCoach },
      onCreated: (id) => void remember(id),
    });
  }

  return (
    <Box data-testid={`entry-task-${entryId}`} sx={{ mt: 0.5, display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
      {task && (
        <Typography variant="body2" component="span">
          {task.archived
            ? t('The task "{title}" is archived.', { title: task.title })
            : t('In your plan: "{title}" · {status} · due {date}', {
              title: task.title, status: t(workStatusLabels[task.status]), date: task.dueDate ? formatDay(task.dueDate) : '–',
            })}
        </Typography>
      )}
      {task && !task.archived
        ? <Button variant="text" aria-label={t('Open the task {title}', { title: task.title })} onClick={() => showTask(task.taskId)}>{t('Open')}</Button>
        : text?.trim() && <Button variant="text" busy={opening} onClick={() => void add()}>{t('Add to my plan')}</Button>}
    </Box>
  );
}
