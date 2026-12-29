import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Plus, X } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useI18n } from '../../i18n/I18nContext';
import type { SituationEntry, SituationEntryKind } from '../../types/situation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Textarea } from '../common/Textarea';
import { KINDS, blankEntry } from './situationParts';

/** Someone the person already has under Who can help. */
export type KnownPerson = { key: string; name: string; partnerId: number | null; helperId: number | null };

type EntryRowsProps = {
  kind: SituationEntryKind;
  entries: SituationEntry[];
  people: KnownPerson[];
  onChange: (entries: SituationEntry[]) => void;
};

/** V134 (FR-134-02, FR-134-03): the rows of one kind. `entries` holds every kind of the part; the others stay as they are. */
export function EntryRows({ kind, entries, people, onChange }: Readonly<EntryRowsProps>) {
  const { t } = useI18n();
  const text = KINDS[kind];
  const box = useRef<HTMLDivElement>(null);
  const added = useRef(false);
  const rows = entries.map((entry, index) => ({ entry, index })).filter((row) => row.entry.kind === kind);

  useEffect(() => {
    if (!added.current) return;
    added.current = false;
    const names = box.current?.querySelectorAll<HTMLElement>('[data-row-name] input, [data-row-name] select');
    names?.[names.length - 1]?.focus();
  }, [entries]);

  const change = (index: number, part: Partial<SituationEntry>) =>
    onChange(entries.map((entry, at) => (at === index ? { ...entry, ...part } : entry)));

  function add() {
    added.current = true;
    onChange([...entries, blankEntry(kind)]);
  }

  function pick(index: number, key: string) {
    const person = people.find((known) => known.key === key);
    change(index, person ? { title: person.name, partnerId: person.partnerId, helperId: person.helperId } : { partnerId: null, helperId: null });
  }

  return (
    <Box ref={box} role="group" aria-label={t(text.list)}>
      <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>{t(text.list)}</Typography>
      <Stack spacing={2}>
        {rows.map(({ entry, index }, position) => (
          <Box key={entry.id ?? `new-${index}`} sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'start' }}>
            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
              {kind === 'PERSON' && people.length > 0 && (
                <label>
                  {t('Choose someone you know, or type a name')}
                  <Select value={people.find((known) => known.partnerId === entry.partnerId && known.helperId === entry.helperId)?.key ?? ''}
                    onChange={(event) => pick(index, event.target.value)}>
                    <option value="">{t('Type a name')}</option>
                    {people.map((known) => <option key={known.key} value={known.key}>{known.name}</option>)}
                  </Select>
                </label>
              )}
              <label data-row-name="" style={text.dates ? { gridColumn: '1 / -1' } : undefined}>
                {t(text.name)}
                <Input value={entry.title} maxLength={200} onChange={(event) => change(index, { title: event.target.value })} />
              </label>
              {text.dates && (
                <>
                  <label>
                    {t('From')}
                    <Input type="date" value={entry.startDate ?? ''} onChange={(event) => change(index, { startDate: event.target.value || null })} />
                  </label>
                  <label>
                    {t('To')}
                    <Input type="date" value={entry.endDate ?? ''} onChange={(event) => change(index, { endDate: event.target.value || null })} />
                  </label>
                </>
              )}
              <label style={text.dates ? { gridColumn: '1 / -1' } : undefined}>
                {t(text.details)}
                <Textarea rows={2} value={entry.details ?? ''} maxLength={2000} onChange={(event) => change(index, { details: event.target.value })} />
              </label>
            </Box>
            <IconButton aria-label={t('Remove {name}', { name: entry.title || `${t(text.name)} ${position + 1}` })}
              onClick={() => onChange(entries.filter((_entry, at) => at !== index))}>
              <X size={ICON_SIZE.control} aria-hidden />
            </IconButton>
          </Box>
        ))}
        <Box>
          <Button variant="text" startIcon={<Plus size={ICON_SIZE.control} aria-hidden />} onClick={add}>{t(text.add)}</Button>
        </Box>
      </Stack>
    </Box>
  );
}
