import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { SituationFact } from '../../types/situation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { KINDS } from './situationParts';

type FactRowProps = {
  fact: SituationFact;
  /** What stands on the page now, where this fact would go. */
  present: string;
  used: boolean;
  busy: boolean;
  onUse: (fact: SituationFact) => void;
  onLeave: () => void;
};

const nameOf = (kind: SituationFact['kind']) => {
  if (kind === 'CURRENT_ROLE') return tr('Current role');
  return kind === 'BACKGROUND' ? tr('Background') : KINDS[kind].name;
};

/** V134 (FR-134-14): one proposed fact, the words it came from, and the person's choice. */
export function FactRow({ fact, present, used, busy, onUse, onLeave }: Readonly<FactRowProps>) {
  const { t } = useI18n();
  const [title, setTitle] = useState(fact.title);
  const [details, setDetails] = useState(fact.details ?? '');
  const label = fact.kind === 'EARLIER_ROLE' ? t('Earlier role') : t(nameOf(fact.kind));
  const long = fact.kind === 'BACKGROUND';
  return (
    <Box role="group" aria-label={`${label}: ${fact.title}`} sx={{ borderTop: 1, borderColor: 'divider', pt: 2, display: 'grid', gap: 1 }}>
      <label>
        {label}
        {long ? <Textarea rows={2} value={title} maxLength={1000} disabled={used} onChange={(event) => setTitle(event.target.value)} />
          : <Input value={title} maxLength={200} disabled={used} onChange={(event) => setTitle(event.target.value)} />}
      </label>
      {!long && fact.organisation && <Typography variant="body2">{fact.organisation}</Typography>}
      {!long && fact.details && (
        <label>
          {t('Details')}
          <Textarea rows={2} value={details} maxLength={1000} disabled={used} onChange={(event) => setDetails(event.target.value)} />
        </label>
      )}
      {(fact.startDate || fact.endDate) && (
        <Typography variant="body2">{[fact.startDate?.slice(0, 7), fact.endDate?.slice(0, 7)].map((date) => date ?? '…').join(' – ')}</Typography>
      )}
      <Typography variant="body2" color="text.secondary">{t('From your text: “{words}”', { words: fact.evidence })}</Typography>
      {present && !used && <Typography variant="body2" color="text.secondary">{t('On the page now: {value}', { value: present })}</Typography>}
      {used ? <Typography variant="body2" role="status">✓ {t('Saved to your situation')}</Typography> : (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="secondary" disabled={busy || !title.trim()} onClick={() => onUse({ ...fact, title: title.trim(), details: details.trim() || null })}>{t('Use this')}</Button>
          <Button variant="text" disabled={busy} onClick={onLeave}>{t('Leave out')}</Button>
        </Box>
      )}
    </Box>
  );
}
