import Typography from '@mui/material/Typography';
import { archiveCriticism, createCriticism, listCriticism, updateCriticism } from '../api/growthApi';
import { LogPage, type LogField } from '../components/growth/LogPage';
import { useI18n } from '../i18n/I18nContext';
import type { CriticismEntry, CriticismRequest } from '../types/growth';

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
  return (
    <LogPage<CriticismEntry>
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
      heading={(entry) => `${entry.source}: ${entry.whatSaid}`}
      details={(entry) => (
        <>
          {entry.usefulPart && <Typography variant="body2">{t('Useful part')}: {entry.usefulPart}</Typography>}
          {entry.changePlanned && <Typography variant="body2">{t('Change')}: {entry.changePlanned}</Typography>}
        </>
      )}
    />
  );
}
