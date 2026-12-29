import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { ComparisonLine } from '../../types/situation';
import type { SelfAssessmentItemRequest, SituationLevel } from '../../types/vision';
import { Button } from '../common/Button';
import { EMPTY_STRENGTH_FORM, StrengthItemForm } from './StrengthItemForm';

/** FR-134-17: words, never a score, and never "you lack this". */
export const LEVELS: Record<SituationLevel, string> = { HAVE: tr('Have it'), PARTLY: tr('Partly'), NOT_SHOWN: tr('Not shown') };

type ComparisonRowProps = {
  line: ComparisonLine;
  dreamId: number;
  busy: boolean;
  onAccept: (request: SelfAssessmentItemRequest) => void;
  onReject: () => void;
};

/** V134 (FR-134-18): one thing the dream asks for, with where it was found, and the person's choice. */
export function ComparisonRow({ line, dreamId, busy, onAccept, onReject }: Readonly<ComparisonRowProps>) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const kind = line.level === 'HAVE' ? 'STRENGTH' : 'WEAKNESS';
  const initial = useMemo(() => ({
    ...EMPTY_STRENGTH_FORM, kind, description: line.asks, evidence: line.evidence ?? '', source: 'CURRENT_SITUATION' as const, level: line.level,
  } as const), [kind, line]);
  return (
    <Box role="group" aria-label={line.asks} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5, display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{line.asks}</Typography>
        <Chip size="small" variant="outlined" label={t(LEVELS[line.level])} />
      </Box>
      <Typography variant="body2" color="text.secondary">
        {line.evidence ? t('You wrote: “{words}”', { words: line.evidence }) : t('Not shown in what you wrote.')}
      </Typography>
      {line.reason && <Typography variant="body2">{line.reason}</Typography>}
      {editing ? <StrengthItemForm dreamId={dreamId} initial={initial} editing={false} saving={busy} onSubmit={onAccept} onCancel={() => setEditing(false)} /> : (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="secondary" disabled={busy}
            onClick={() => onAccept({ dreamId, kind, description: line.asks, evidence: line.evidence ?? undefined, source: 'CURRENT_SITUATION', level: line.level })}>
            {kind === 'STRENGTH' ? t('Accept as a strength') : t('Accept as a gap')}
          </Button>
          <Button variant="text" disabled={busy} onClick={() => setEditing(true)}>{t('Edit')}</Button>
          <Button variant="text" disabled={busy} onClick={onReject}>{t('Reject')}</Button>
        </Box>
      )}
    </Box>
  );
}
