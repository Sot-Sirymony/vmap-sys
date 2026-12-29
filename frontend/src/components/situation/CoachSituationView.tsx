import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { useI18n } from '../../i18n/I18nContext';
import type { CoachSituation, CoachSituationItem, SituationPart } from '../../types/situation';
import { dayOf } from '../money/warningTexts';
import { LEVELS } from '../strengths/ComparisonRow';
import { PARTS } from './situationParts';

function ItemLine({ item }: Readonly<{ item: CoachSituationItem }>) {
  const { t } = useI18n();
  const due = item.nextActionDue ? formatDate(dayOf(item.nextActionDue)) : t('no date');
  return (
    <Box component="li">
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{item.description}</Typography>
        <Chip size="small" variant="outlined" label={item.kind === 'STRENGTH' ? t('Strength') : t('Gap')} />
        {item.level && <Chip size="small" variant="outlined" label={t(LEVELS[item.level])} />}
        {item.topGap && <Chip size="small" label={t('Top gap')} />}
      </Box>
      {item.evidence && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{item.evidence}</Typography>}
      {item.nextAction && <Typography variant="body2">{t('Next action: {name} ({date})', { name: item.nextAction, date: due })}</Typography>}
    </Box>
  );
}

/** V134 (FR-134-34): what a coach reads of a situation. The person sees this same view before sharing it. */
export function CoachSituationView({ view }: Readonly<{ view: CoachSituation }>) {
  const { t } = useI18n();
  const YES_NO: Record<string, string> = { YES: t('Yes'), NO: t('No') };
  const since = view.roleSince ? t('since {date}', { date: formatDate(dayOf(view.roleSince)) }) : null;
  const words: Record<SituationPart, (string | null)[]> = {
    WORK: [[view.roleTitle, view.organisation, since].filter(Boolean).join(', '), view.duties],
    BACKGROUND: [view.background],
    SKILLS: [],
    RESOURCES: [view.hoursPerWeek === null ? null : t('{count} hours a week', { count: view.hoursPerWeek }), view.tools, view.limits],
  };
  const parts = (Object.keys(PARTS) as SituationPart[]).map((part) => ({
    title: t(PARTS[part].title),
    lines: [
      ...words[part],
      ...view.entries.filter((entry) => PARTS[part].kinds.includes(entry.kind))
        .map((entry) => [entry.title, entry.details, [entry.startDate, entry.endDate].filter((day): day is string => Boolean(day)).map((day) => formatDate(dayOf(day))).join(' – ')]
          .filter(Boolean).join(' · ')),
    ].filter((line): line is string => Boolean(line)),
  }));
  const own = view.fields.map((field) => `${field.name}: ${field.type === 'DATE' ? formatDate(dayOf(field.value)) : YES_NO[field.value] ?? field.value}`);
  const shown = [...parts, { title: t('My own fields'), lines: own }].filter((part) => part.lines.length > 0);
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {shown.length === 0 && view.dreams.length === 0 && <Typography variant="body2">{t('Nothing to show yet.')}</Typography>}
      {shown.map((part) => (
        <Box component="section" key={part.title} aria-label={part.title}>
          <Typography variant="subtitle2" component="h3">{part.title}</Typography>
          {part.lines.map((line) => <Typography key={line} variant="body2" sx={{ overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>{line}</Typography>)}
        </Box>
      ))}
      {view.dreams.map((dream) => (
        <Box component="section" key={dream.dreamId} aria-label={dream.title}>
          <Typography variant="subtitle2" component="h3">{t('Strengths and gaps for {name}', { name: dream.title })}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
            {dream.items.map((item) => <ItemLine key={item.id} item={item} />)}
          </Box>
        </Box>
      ))}
      {view.checkedAt && (
        <Typography variant="body2" color="text.secondary">{t('Last checked on {date}', { date: formatDate(new Date(view.checkedAt)) })}</Typography>
      )}
    </Box>
  );
}
