import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import type { CurrentSituation, SituationPart } from '../../types/situation';
import { PARTS } from '../situation/situationParts';

type SituationSummaryProps = {
  situation: CurrentSituation;
  /** FR-134-05: only what may be sent to AI, so that the person sees exactly what goes. */
  sentOnly?: boolean;
};

/** V134 (FR-134-20): what I wrote in My situation, short and to read only. */
export function SituationSummary({ situation, sentOnly = false }: Readonly<SituationSummaryProps>) {
  const { t } = useI18n();
  const hidden = (part: SituationPart) => sentOnly && situation.noAiParts.includes(part);
  const rows = (Object.keys(PARTS) as SituationPart[]).filter((part) => !hidden(part)).map((part) => {
    const own = {
      WORK: [[situation.roleTitle, situation.organisation].filter(Boolean).join(', '), situation.duties],
      BACKGROUND: [situation.background],
      SKILLS: [],
      RESOURCES: [situation.hoursPerWeek === null ? null : t('{count} hours a week', { count: situation.hoursPerWeek }), situation.tools, situation.limits],
    }[part];
    const entries = situation.entries.filter((entry) => PARTS[part].kinds.includes(entry.kind)).map((entry) => entry.title);
    return { title: t(PARTS[part].title), words: [...own, ...entries].filter(Boolean).join(' · ') };
  });
  const fields = situation.fields.filter((field) => !sentOnly || !field.noAi);
  const YES_NO: Record<string, string> = { YES: t('Yes'), NO: t('No') };
  rows.push(...fields.map((field) => ({ title: field.name, words: [YES_NO[field.value] ?? field.value, field.currency].filter(Boolean).join(' ') })));
  const shown = rows.filter((row) => row.words);
  const left = sentOnly && (situation.noAiParts.length > 0 || situation.fields.some((field) => field.noAi));
  return (
    <Box component="section" aria-label={t('My situation')} sx={{ display: 'grid', gap: 0.5 }}>
      <Typography variant="subtitle2" component="h3">{t('My situation')}</Typography>
      {shown.length === 0 && <Typography variant="body2" color="text.secondary">{t('Nothing is written there yet.')}</Typography>}
      {shown.map((row) => <Typography key={row.title} variant="body2" sx={{ overflowWrap: 'anywhere' }}><strong>{row.title}:</strong> {row.words}</Typography>)}
      {left && <Typography variant="body2" color="text.secondary">{t("What you marked Don't send to AI is left out.")}</Typography>}
      <Link component={RouterLink} to="/my-situation" variant="body2">{t('Change it')}</Link>
    </Box>
  );
}
