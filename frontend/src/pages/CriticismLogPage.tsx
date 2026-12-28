import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { archiveCriticism, createCriticism, listCriticism, restoreCriticism, setCriticismChangeMade, updateCriticism } from '../api/growthApi';
import { Button } from '../components/common/Button';
import { AddToPlan } from '../components/growth/AddToPlan';
import { LogPage, type LogField, type LogFilter } from '../components/growth/LogPage';
import { useAuth } from '../context/AuthContext';
import { failed } from '../hooks/useArchiveUndo';
import { useEntryTasks } from '../hooks/useEntryTasks';
import { useI18n } from '../i18n/I18nContext';
import type { CriticismEntry, CriticismRequest } from '../types/growth';
import { formatDay } from '../utils/formatDay';
import { localDateIso } from '../utils/localDate';

const FIELDS: LogField[] = [
  { key: 'entryDate', label: 'Date', kind: 'date' },
  { key: 'source', label: 'Who said it', kind: 'text', required: true },
  { key: 'whatSaid', label: 'What was said', kind: 'textarea', required: true },
  { key: 'usefulPart', label: 'The useful part', kind: 'textarea', hint: 'Even harsh words can hold one true thing.' },
  { key: 'changePlanned', label: 'The change I will make', kind: 'textarea' },
];

/** V66 (GS-FR-26): criticism received, the useful part, and the change it leads to. */
export function CriticismLogPage() {
  const { t } = useI18n();
  const entryTasks = useEntryTasks('CRITICISM');
  const filters = useMemo<LogFilter<CriticismEntry>[]>(() => [
    { key: 'change', label: t('Change'), options: [{ value: 'made', label: t('Change made') }, { value: 'open', label: t('Change not made yet') }],
      valueOf: (entry) => (entry.changeMadeOn ? 'made' : entry.changePlanned ? 'open' : '') },
  ], [t]);
  return (
    <LogPage<CriticismEntry>
      name="criticism"
      whenToUse="criticism-log"
      privacy="criticism"
      filters={filters}
      title={t('Criticism Log')}
      subtitle={t('Turn what others say into one useful change')}
      addLabel={t('Log criticism')}
      emptyText={t('No criticism logged yet. When someone criticises your work, write it here and find the useful part.')}
      fields={FIELDS}
      blank={{ entryDate: '', source: '', whatSaid: '', usefulPart: '', changePlanned: '' }}
      list={listCriticism}
      create={(token, values) => createCriticism(token, values as unknown as CriticismRequest)}
      update={(token, id, values) => updateCriticism(token, id, values as unknown as CriticismRequest)}
      archive={archiveCriticism}
      restore={restoreCriticism}
      heading={(entry) => `${entry.source}: ${entry.whatSaid}`}
      details={(entry, { goBack, reload }) => (
        <>
          {entry.usefulPart && <Typography variant="body2">{t('Useful part')}: {entry.usefulPart}</Typography>}
          {entry.changePlanned && <Typography variant="body2">{t('Change')}: {entry.changePlanned}</Typography>}
          {!entry.archived && (
            <>
              {entry.changePlanned && <ChangeMade entry={entry} onChanged={reload} />}
              <AddToPlan kind="CRITICISM" entryId={entry.id} text={entry.changePlanned} entryTasks={entryTasks} onBack={goBack} />
            </>
          )}
        </>
      )}
    />
  );
}

/** V107 (FR-107-16): the planned change was made, with its day. */
function ChangeMade({ entry, onChanged }: Readonly<{ entry: CriticismEntry; onChanged: () => Promise<void> }>) {
  const { t } = useI18n();
  const { token } = useAuth();
  // What was just ticked, until the answer is there.
  const [ticked, setTicked] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  // V69 (DC-FR-08): the day, while it is being changed.
  const [date, setDate] = useState<string | null>(null);

  async function changeDate() {
    if (!token || !date) return;
    setError('');
    try {
      await setCriticismChangeMade(token, entry.id, true, date);
      await onChanged();
      setDate(null);
    } catch (failure) {
      setError(failed(t('This could not be saved.'), failure));
    }
  }

  async function tick(made: boolean) {
    if (!token) return;
    setTicked(made);
    setError('');
    try {
      // The person's own day, which the server's day may not be.
      await setCriticismChangeMade(token, entry.id, made, made ? localDateIso() : undefined);
      await onChanged();
    } catch (failure) {
      setError(failed(t('This could not be saved.'), failure));
    } finally {
      setTicked(null);
    }
  }

  return (
    <>
      <FormControlLabel disabled={ticked !== null} control={<Checkbox checked={ticked ?? Boolean(entry.changeMadeOn)} onChange={(event) => void tick(event.target.checked)} />}
        label={entry.changeMadeOn ? t('I made this change. Made on {date}', { date: formatDay(entry.changeMadeOn) }) : t('I made this change')} />
      {entry.changeMadeOn && date === null && (
        <Button variant="text" onClick={() => setDate(entry.changeMadeOn ?? null)}>{t('Change date')}</Button>
      )}
      {entry.changeMadeOn && date !== null && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <TextField type="date" size="small" label={t('Made on')} value={date} slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: localDateIso() } }}
            onChange={(event) => setDate(event.target.value)} />
          <Button variant="secondary" disabled={!date} onClick={() => void changeDate()}>{t('Save date')}</Button>
          <Button variant="text" onClick={() => setDate(null)}>{t('Cancel')}</Button>
        </Stack>
      )}
      {error && <Alert severity="error">{error}</Alert>}
    </>
  );
}
