import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { listAttitudeCheckIns } from '../api/dailyPlanApi';
import { archiveFearEntry, createFearEntry, listFearEntries, restoreFearEntry, updateFearEntry } from '../api/fearEntryApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { AddToPlan } from '../components/growth/AddToPlan';
import { LogPage, type LogField } from '../components/growth/LogPage';
import { useAuth } from '../context/AuthContext';
import { useEntryTasks } from '../hooks/useEntryTasks';
import { useI18n } from '../i18n/I18nContext';
import type { AttitudeCheckIn, FearEntry, FearEntryRequest } from '../types/vision';
import { fearLikelihoodLabels } from '../utils/enumLabels';
import { dayOfMoment } from '../utils/localDate';

const FIELDS: LogField[] = [
  { key: 'fear', label: 'What are you afraid of?', kind: 'text', required: true },
  { key: 'worstCase', label: 'What is the worst that could happen?', kind: 'textarea', required: true },
  { key: 'likelihood', label: 'How likely is that?', kind: 'select', required: true,
    options: Object.entries(fearLikelihoodLabels).map(([value, label]) => ({ value, label })) },
  { key: 'firstTest', label: 'What is a low-risk first test?', kind: 'textarea', required: true },
];

const newestFirst = (left: FearEntry, right: FearEntry) => right.createdAt.localeCompare(left.createdAt) || right.id - left.id;

/**
 * FR-65: the dated logs. Fears are written here and attitude history is read
 * here. V107 (FR-107-07, FR-107-19): it works like the other logs, with the
 * list first, and criticism has its home in the Criticism Log.
 */
export function JournalPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const entryTasks = useEntryTasks('FEAR');
  // V17 BL-FR-34: the chain check's "Write it down in the fear journal" lands on a new fear, ready to type.
  const [searchParams] = useSearchParams();
  const list = useCallback(async (token: string, includeArchived: boolean) =>
    [...await listFearEntries(token, includeArchived)].sort(newestFirst), []);

  return (
    <LogPage<FearEntry>
      name="fear"
      whenToUse="journal"
      privacy="journal"
      title={t('Journal')}
      subtitle={t('Private, dated logs of your fears and attitude')}
      addLabel={t('Write down a fear')}
      editLabel={t('Edit this fear')}
      emptyText={t('No fears written down yet.')}
      moreActions={<Button variant="secondary" onClick={() => navigate('/criticism-log')}>{t('Criticism log')}</Button>}
      startOpen={searchParams.get('newFear') === '1'}
      fields={FIELDS}
      blank={{ fear: '', worstCase: '', likelihood: 'MEDIUM', firstTest: '' }}
      list={list}
      create={(token, values, saveNumber) => createFearEntry(token, values as unknown as FearEntryRequest, saveNumber)}
      // Keeps any dream link the entry already has.
      update={(token, id, values, entry) => updateFearEntry(token, id,
        { ...values as unknown as FearEntryRequest, relatedDreamId: entry.relatedDreamId ?? undefined })}
      archive={archiveFearEntry}
      restore={restoreFearEntry}
      heading={(entry) => entry.fear}
      details={(entry, { goBack }) => (
        <>
          <Typography variant="caption" color="text.secondary" component="div">
            {t('{date} · {level} likelihood', { date: dayOfMoment(entry.createdAt), level: t(fearLikelihoodLabels[entry.likelihood]) })}
          </Typography>
          <Typography variant="body2">{t('Worst case: {text}', { text: entry.worstCase })}</Typography>
          <Typography variant="body2">{t('First test: {text}', { text: entry.firstTest })}</Typography>
          {!entry.archived && (
            <AddToPlan kind="FEAR" entryId={entry.id} text={entry.firstTest} entryTasks={entryTasks} onBack={goBack} />
          )}
        </>
      )}
      after={<AttitudeHistory />}
    />
  );
}

function AttitudeHistory() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [checkIns, setCheckIns] = useState<AttitudeCheckIn[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      setCheckIns(await listAttitudeCheckIns(token));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('Unable to load your journal.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader title={t('Attitude history')} slotProps={{ title: { component: 'h2' } }} subheader={t('Your last 30 check-ins, from the Today page')} />
      <CardContent>
        {error && <ErrorMessage message={error} onRetry={() => void load()} />}
        {checkIns?.length === 0 && <EmptyState>{t('No check-ins yet.')}</EmptyState>}
        <Stack spacing={0.5}>
          {checkIns?.map((checkIn) => (
            <Typography variant="body2" key={checkIn.id}>
              <strong>{checkIn.checkInDate}</strong> · {(checkIn.score ? t('{score} of 5', { score: checkIn.score }) : t('No score'))}{checkIn.note ? ` · ${checkIn.note}` : ''}
            </Typography>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
