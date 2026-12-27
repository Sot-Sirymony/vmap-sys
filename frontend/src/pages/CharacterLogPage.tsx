import { useMemo } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { archiveCharacter, createCharacter, listCharacter, restoreCharacter, updateCharacter } from '../api/growthApi';
import { LogPage, type LogField, type LogFilter, type Values } from '../components/growth/LogPage';
import { useI18n } from '../i18n/I18nContext';
import { localDateIso } from '../utils/localDate';
import type { CharacterEntry, CharacterRequest } from '../types/growth';

/** V67 (GW-FR-06): the Wisdom BRD's four qualities, in this order (it also breaks ties, GW-FR-07). */
export const QUALITIES = ['Honesty', 'Kindness', 'Generosity', 'Graciousness'] as const;
const OTHER = 'OTHER';
const LAST_DAYS = 28;

/** An entry's quality as one of the four (case ignored), or null for anything else. */
export function qualityOf(text: string): (typeof QUALITIES)[number] | null {
  const found = QUALITIES.find((quality) => quality.toLowerCase() === text.trim().toLowerCase());
  return found ?? null;
}

const FIELDS: LogField[] = [
  { key: 'entryDate', label: 'Date', kind: 'date' },
  { key: 'qualityChoice', label: 'Quality I practised', kind: 'select', required: true,
    options: [...QUALITIES.map((quality) => ({ value: quality, label: quality })), { value: OTHER, label: 'Other' }] },
  { key: 'qualityOther', label: 'Other quality', kind: 'text', showWhen: (values) => values.qualityChoice === OTHER },
  { key: 'situation', label: 'The situation', kind: 'textarea', required: true },
  { key: 'whatIDid', label: 'What I did', kind: 'textarea' },
  { key: 'result', label: 'What happened', kind: 'textarea' },
];

/** V67 (GW-FR-07): counts over the last 28 days and the least practised of the four. */
export function lastFourWeeks(entries: CharacterEntry[], today: string) {
  const from = new Date(`${today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (LAST_DAYS - 1));
  const since = from.toISOString().slice(0, 10);
  const recent = entries.filter((entry) => entry.entryDate >= since && entry.entryDate <= today);
  const counts = Object.fromEntries(QUALITIES.map((quality) => [quality, 0])) as Record<(typeof QUALITIES)[number], number>;
  let other = 0;
  for (const entry of recent) {
    const quality = qualityOf(entry.quality);
    if (quality) counts[quality] += 1;
    else other += 1;
  }
  // The lowest count; a tie goes to the first in the fixed order. Other is never suggested.
  const least = QUALITIES.reduce((lowest, quality) => (counts[quality] < counts[lowest] ? quality : lowest), QUALITIES[0]);
  return { counts, other, least, any: recent.length > 0 };
}

/** V66 (GS-FR-28) and V67 (GW-FR-06, GW-FR-07): a quality practised in a real situation. */
export function CharacterLogPage() {
  const { t } = useI18n();
  const filters = useMemo<LogFilter<CharacterEntry>[]>(() => [
    { key: 'quality', label: t('Quality'), options: [...QUALITIES.map((quality) => ({ value: quality as string, label: t(quality) })), { value: OTHER, label: t('Other') }],
      valueOf: (entry) => qualityOf(entry.quality) ?? OTHER },
  ], [t]);
  return (
    <LogPage<CharacterEntry>
      name="character"
      whenToUse="character-log"
      privacy="log"
      filters={filters}
      title={t('Character Log')}
      subtitle={t('Notice the qualities you practise, one situation at a time')}
      addLabel={t('Log a moment')}
      emptyText={t('No entries yet. Write down a moment when you practised a quality you want to grow.')}
      fields={FIELDS}
      blank={{ entryDate: '', qualityChoice: '', qualityOther: '', situation: '', whatIDid: '', result: '' }}
      list={listCharacter}
      fromEntry={(entry) => {
        const quality = qualityOf(entry.quality);
        return {
          entryDate: entry.entryDate, qualityChoice: quality ?? OTHER, qualityOther: quality ? '' : entry.quality,
          situation: entry.situation, whatIDid: entry.whatIDid ?? '', result: entry.result ?? '',
        };
      }}
      validate={(values) => (values.qualityChoice === OTHER && String(values.qualityOther ?? '').trim() === ''
        ? t('Write the quality, or pick one of the four.') : null)}
      toRequest={(values: Values) => {
        const { qualityChoice, qualityOther, ...rest } = values;
        return { ...rest, quality: qualityChoice === OTHER ? qualityOther : qualityChoice };
      }}
      create={(token, values) => createCharacter(token, values as unknown as CharacterRequest)}
      update={(token, id, values) => updateCharacter(token, id, values as unknown as CharacterRequest)}
      archive={archiveCharacter}
      restore={restoreCharacter}
      heading={(entry) => `${qualityOf(entry.quality) ? t(qualityOf(entry.quality) as string) : entry.quality}: ${entry.situation}`}
      summary={(entries) => <LastFourWeeks entries={entries} />}
      details={(entry) => (
        <>
          {entry.whatIDid && <Typography variant="body2">{t('What I did')}: {entry.whatIDid}</Typography>}
          {entry.result && <Typography variant="body2">{t('What happened')}: {entry.result}</Typography>}
        </>
      )}
    />
  );
}

function LastFourWeeks({ entries }: { entries: CharacterEntry[] }) {
  const { t } = useI18n();
  const { counts, other, least, any } = lastFourWeeks(entries, localDateIso());
  return (
    <Card component="section" aria-label={t('Your last 4 weeks')} variant="outlined">
      <CardContent>
        <Typography variant="subtitle1" component="h2">{t('Your last 4 weeks')}</Typography>
        {any ? (
          <>
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
              {QUALITIES.map((quality) => <Chip key={quality} label={`${t(quality)}: ${counts[quality]}`} />)}
              <Chip variant="outlined" label={`${t('Other')}: ${other}`} />
            </Stack>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {t('Least practised: {quality}. Practise it this week?', { quality: t(least) })}
            </Typography>
          </>
        ) : (
          <Typography variant="body2" sx={{ mt: 1 }}>{t('Log a quality to see your last 4 weeks.')}</Typography>
        )}
      </CardContent>
    </Card>
  );
}
