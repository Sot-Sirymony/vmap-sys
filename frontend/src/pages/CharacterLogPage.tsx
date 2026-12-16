import Typography from '@mui/material/Typography';
import { archiveCharacter, createCharacter, listCharacter, updateCharacter } from '../api/growthApi';
import { LogPage, type LogField } from '../components/growth/LogPage';
import { useI18n } from '../i18n/I18nContext';
import type { CharacterEntry, CharacterRequest } from '../types/growth';

const FIELDS: LogField[] = [
  { key: 'entryDate', label: 'Date', kind: 'date' },
  { key: 'quality', label: 'Quality I practised', kind: 'text', required: true, hint: 'For example: honesty, patience, generosity, humility.' },
  { key: 'situation', label: 'The situation', kind: 'textarea', required: true },
  { key: 'whatIDid', label: 'What I did', kind: 'textarea' },
  { key: 'result', label: 'What happened', kind: 'textarea' },
];

/** V66 (GS-FR-28): a quality practised in a real situation. */
export function CharacterLogPage() {
  const { t } = useI18n();
  return (
    <LogPage<CharacterEntry>
      title={t('Character Log')}
      subtitle={t('Notice the qualities you practise, one situation at a time')}
      addLabel={t('Log a moment')}
      emptyText={t('No entries yet. Write down a moment when you practised a quality you want to grow.')}
      fields={FIELDS}
      blank={{ entryDate: '', quality: '', situation: '', whatIDid: '', result: '' }}
      list={listCharacter}
      create={(token, values) => createCharacter(token, values as unknown as CharacterRequest)}
      update={(token, id, values) => updateCharacter(token, id, values as unknown as CharacterRequest)}
      archive={archiveCharacter}
      heading={(entry) => `${entry.quality}: ${entry.situation}`}
      details={(entry) => (
        <>
          {entry.whatIDid && <Typography variant="body2">{t('What I did')}: {entry.whatIDid}</Typography>}
          {entry.result && <Typography variant="body2">{t('What happened')}: {entry.result}</Typography>}
        </>
      )}
    />
  );
}
