import { useMemo } from 'react';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { archiveRelationship, createRelationship, listRelationships, restoreRelationship, updateRelationship } from '../api/growthApi';
import { LogPage, type LogField, type LogFilter } from '../components/growth/LogPage';
import { useI18n } from '../i18n/I18nContext';
import type { RelationshipEntry, RelationshipRequest } from '../types/growth';

const FIELDS: LogField[] = [
  { key: 'entryDate', label: 'Date', kind: 'date' },
  { key: 'person', label: 'Person', kind: 'text', required: true },
  { key: 'whatHappened', label: 'What happened', kind: 'textarea', required: true },
  { key: 'listenedFirst', label: 'I listened first', kind: 'checkbox' },
  { key: 'answeredGently', label: 'I answered gently', kind: 'checkbox' },
  { key: 'admittedPart', label: 'I admitted my part', kind: 'checkbox' },
  { key: 'didGood', label: 'I did good to them', kind: 'checkbox' },
  { key: 'status', label: 'Status', kind: 'select', required: true,
    options: [{ value: 'OPEN', label: 'Open' }, { value: 'RESOLVED', label: 'Resolved' }] },
  // V67 (GW-FR-08): asked once Resolved is chosen, optional; resolving never needs it.
  { key: 'outcome', label: 'Outcome (optional)', kind: 'textarea', maxLength: 2000, showWhen: (values) => values.status === 'RESOLVED' },
];

const STEPS: { key: keyof RelationshipEntry; label: string }[] = [
  { key: 'listenedFirst', label: 'Listened first' },
  { key: 'answeredGently', label: 'Answered gently' },
  { key: 'admittedPart', label: 'Admitted my part' },
  { key: 'didGood', label: 'Did good to them' },
];

/** V66 (GS-FR-29): a conflict or moment with someone, and the four-step checklist. */
export function RelationshipLogPage() {
  const { t } = useI18n();
  const filters = useMemo<LogFilter<RelationshipEntry>[]>(() => [
    { key: 'status', label: t('Status'), options: [{ value: 'OPEN', label: t('Open') }, { value: 'RESOLVED', label: t('Resolved') }],
      valueOf: (entry) => entry.status },
  ], [t]);
  return (
    <LogPage<RelationshipEntry>
      name="relationship"
      whenToUse="relationship-log"
      privacy="log"
      filters={filters}
      title={t('Relationship Log')}
      subtitle={t('Handle conflict in four steps and keep relationships strong')}
      addLabel={t('Log a moment')}
      emptyText={t('No entries yet. After a hard conversation, write it here and check the four steps.')}
      fields={FIELDS}
      blank={{ entryDate: '', person: '', whatHappened: '', listenedFirst: false, answeredGently: false, admittedPart: false,
        didGood: false, status: 'OPEN', outcome: '' }}
      list={listRelationships}
      create={(token, values) => createRelationship(token, values as unknown as RelationshipRequest)}
      update={(token, id, values) => updateRelationship(token, id, values as unknown as RelationshipRequest)}
      archive={archiveRelationship}
      restore={restoreRelationship}
      heading={(entry) => `${entry.person}: ${entry.whatHappened}`}
      details={(entry) => (
        <>
        {entry.outcome && <Typography variant="body2" sx={{ mt: 1 }}>{t('Outcome')}: {entry.outcome}</Typography>}
        <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
          <Chip size="small" color={entry.status === 'RESOLVED' ? 'success' : 'warning'}
            label={entry.status === 'RESOLVED' ? t('Resolved') : t('Open')} />
          {STEPS.map((step) => (
            <Chip key={step.key} size="small" variant="outlined"
              label={`${entry[step.key] ? '✓' : '○'} ${t(step.label)}`} />
          ))}
        </Stack>
        </>
      )}
    />
  );
}
