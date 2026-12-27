import { useCallback, useEffect, useMemo, useState } from 'react';
import { inViewOnly } from '../utils/visibility';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { listGoals } from '../api/goalApi';
import { archiveSetback, createSetback, listSetbacks, restoreSetback, updateSetback } from '../api/growthApi';
import { AddToPlan } from '../components/growth/AddToPlan';
import { LogPage, type LogField, type LogFilter } from '../components/growth/LogPage';
import { useAuth } from '../context/AuthContext';
import { useEntryTasks } from '../hooks/useEntryTasks';
import { useI18n } from '../i18n/I18nContext';
import type { Setback, SetbackRequest } from '../types/growth';
import type { Goal } from '../types/vision';

/** V66 (GS-FR-23, BR-14): attempts and setbacks per goal; Complete needs a lesson and a next try. */
export function SetbacksPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const entryTasks = useEntryTasks('SETBACK');
  const [goals, setGoals] = useState<Goal[]>([]);
  /** The goals the entries name, which may include one that is finished by now. */
  const [namedGoals, setNamedGoals] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    if (!token) return;
    listGoals(token).then(setGoals).catch(() => setGoals([]));
  }, [token]);

  const fields = useMemo<LogField[]>(() => [
    { key: 'goalId', label: 'Goal', kind: 'select',
      options: [{ value: '', label: 'No goal' }, ...inViewOnly(goals).map((goal) => ({ value: String(goal.id), label: goal.title }))] },
    { key: 'entryDate', label: 'Date', kind: 'date' },
    { key: 'whatHappened', label: 'What I tried, or what happened', kind: 'textarea', required: true },
    { key: 'result', label: 'Result', kind: 'text' },
    { key: 'causes', label: 'Causes', kind: 'textarea' },
    { key: 'lesson', label: 'Lesson', kind: 'textarea', hint: 'Needed to mark it complete.' },
    { key: 'nextTry', label: 'Next try', kind: 'text', hint: 'Needed to mark it complete.' },
    { key: 'status', label: 'Status', kind: 'select', required: true,
      options: [{ value: 'OPEN', label: 'Open' }, { value: 'COMPLETE', label: 'Complete' }] },
  ], [goals]);

  const filters = useMemo<LogFilter<Setback>[]>(() => [
    { key: 'goalId', label: t('Goal'), options: namedGoals, valueOf: (entry) => String(entry.goalId ?? '') },
    { key: 'status', label: t('Status'), options: [{ value: 'OPEN', label: t('Open') }, { value: 'COMPLETE', label: t('Complete') }],
      valueOf: (entry) => entry.status },
  ], [namedGoals, t]);

  const list = useCallback(async (userToken: string, includeArchived: boolean) => {
    const entries = await listSetbacks(userToken, includeArchived);
    const titles = new Map(entries.filter((entry) => entry.goalId).map((entry) => [String(entry.goalId), entry.goalTitle ?? '']));
    setNamedGoals([...titles].map(([value, label]) => ({ value, label })));
    return entries;
  }, []);

  return (
    <LogPage<Setback>
      name="setback"
      whenToUse="setbacks"
      privacy="log"
      filters={filters}
      title={t('Setbacks & Attempts')}
      subtitle={t('Every attempt teaches something. Write the lesson, then try again.')}
      addLabel={t('Log an attempt')}
      emptyText={t('No attempts logged yet. When something does not work, write it here with the lesson and your next try.')}
      fields={fields}
      blank={{ goalId: '', entryDate: '', whatHappened: '', result: '', causes: '', lesson: '', nextTry: '', status: 'OPEN' }}
      list={list}
      create={(token, values) => createSetback(token, values as unknown as SetbackRequest)}
      update={(token, id, values) => updateSetback(token, id, values as unknown as SetbackRequest)}
      archive={archiveSetback}
      restore={restoreSetback}
      heading={(entry) => entry.whatHappened}
      details={(entry, { goBack }) => (
        <>
          <Chip size="small" sx={{ mt: 1, mr: 1 }} color={entry.status === 'COMPLETE' ? 'success' : 'warning'}
            label={entry.status === 'COMPLETE' ? t('Complete') : t('Open')} />
          {entry.goalTitle && <Typography variant="caption">{t('Goal')}: {entry.goalTitle}</Typography>}
          {entry.lesson && <Typography variant="body2">{t('Lesson')}: {entry.lesson}</Typography>}
          {entry.nextTry && <Typography variant="body2">{t('Next try')}: {entry.nextTry}</Typography>}
          {!entry.archived && (
            <AddToPlan kind="SETBACK" entryId={entry.id} text={entry.nextTry} goalId={entry.goalId} entryTasks={entryTasks} onBack={goBack} />
          )}
        </>
      )}
    />
  );
}
